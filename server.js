const express = require('express');
const cors = require('cors');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const moment = require('moment');
require('dotenv').config();

const app = express();
const PORT = process.env.APP_PORT || 3001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Session management
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

app.use(express.json());

// Oracle Access Manager 14c API Service
class OAMService {
  constructor() {
    this.baseUrl = process.env.OAM_BASE_URL;
    this.username = process.env.OAM_USERNAME;
    this.password = process.env.OAM_PASSWORD;
    this.certPath = process.env.OAM_CERT_PATH;
  }

  async makeRequest(method, endpoint, data = null) {
    try {
      const config = {
        method,
        url: `${this.baseUrl}${endpoint}`,
        auth: {
          username: this.username,
          password: this.password
        },
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      };

      if (this.certPath) {
        config.httpsAgent = new (require('https').Agent)({
          ca: require('fs').readFileSync(this.certPath)
        });
      }

      if (data) {
        config.data = data;
      }

      const response = await axios(config);
      return response.data;
    } catch (error) {
      console.error('OAM API Error:', error.response?.data || error.message);
      throw new Error('Failed to communicate with Oracle Access Manager');
    }
  }

  async getUserPasswordPolicy(username) {
    return this.makeRequest('GET', `/oam/services/api/v1/users/${username}/passwordPolicy`);
  }

  async validatePassword(username, currentPassword) {
    return this.makeRequest('POST', `/oam/services/api/v1/users/${username}/validatePassword`, {
      currentPassword
    });
  }

  async changePassword(username, currentPassword, newPassword) {
    return this.makeRequest('POST', `/oam/services/api/v1/users/${username}/changePassword`, {
      currentPassword,
      newPassword
    });
  }

  async getUserInfo(username) {
    return this.makeRequest('GET', `/oam/services/api/v1/users/${username}`);
  }

  async createUser(userData) {
    return this.makeRequest('POST', '/oam/services/api/v1/users', userData);
  }

  async resetPassword(username, email) {
    return this.makeRequest('POST', `/oam/services/api/v1/users/${username}/resetPassword`, { email });
  }

  async updateOUDFlags(username, flags) {
    return this.makeRequest('PATCH', `/oam/services/api/v1/users/${username}/oudFlags`, flags);
  }

  async setupTwoFactorAuth(username, method) {
    // OAM Adaptive Authentication Plugin handles 2FA setup
    return this.makeRequest('POST', '/oam/services/rest/11.1.2.3.0/adaptiveauth/setup', { 
      username,
      method 
    });
  }

  async verifyTwoFactorAuth(username, code, method) {
    // OAM Adaptive Authentication Plugin handles 2FA verification
    return this.makeRequest('POST', '/oam/services/rest/11.1.2.3.0/adaptiveauth/verify', { 
      username,
      code,
      method 
    });
  }

  async disableTwoFactorAuth(username) {
    // OAM Adaptive Authentication Plugin handles 2FA disable
    return this.makeRequest('POST', '/oam/services/rest/11.1.2.3.0/adaptiveauth/disable', { 
      username 
    });
  }

  async resendTwoFactorCode(username, method) {
    // OAM Adaptive Authentication Plugin handles code resend
    return this.makeRequest('POST', '/oam/services/rest/11.1.2.3.0/adaptiveauth/resend', { 
      username,
      method 
    });
  }

  async getTwoFactorStatus(username) {
    // OAM Adaptive Authentication Plugin provides 2FA status
    return this.makeRequest('GET', `/oam/services/rest/11.1.2.3.0/adaptiveauth/status/${username}`);
  }
}

const oamService = new OAMService();

// OIG Password Policy Validation
const validatePasswordComplexity = (password) => {
  const errors = [];
  
  // Minimum length
  const minLength = parseInt(process.env.PASSWORD_MIN_LENGTH) || 8;
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters`);
  }

  // Uppercase letter
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  // Lowercase letter
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  // Number
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  // Special character
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  // Password history check (would need to be implemented with actual history storage)
  // This is a placeholder for OIG password history enforcement
  
  return {
    valid: errors.length === 0,
    message: errors.join('; ')
  };
};

// Password policy middleware
const checkPasswordPolicy = async (req, res, next) => {
  try {
    const username = req.session.user?.username;
    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userInfo = await oamService.getUserInfo(username);
    const passwordPolicy = await oamService.getUserPasswordPolicy(username);
    
    const lastPasswordChange = moment(userInfo.passwordChangedTime);
    const now = moment();
    const daysSinceChange = now.diff(lastPasswordChange, 'days');
    
    const passwordExpiryDays = parseInt(process.env.PASSWORD_EXPIRY_DAYS) || 90;
    const warningDays = parseInt(process.env.PASSWORD_WARNING_DAYS) || 76;
    
    const daysUntilExpiry = passwordExpiryDays - daysSinceChange;
    
    req.passwordPolicy = {
      daysSinceChange,
      daysUntilExpiry,
      isExpired: daysSinceChange >= passwordExpiryDays,
      shouldPrompt: daysSinceChange >= warningDays,
      passwordExpiryDays,
      warningDays,
      lastPasswordChange: userInfo.passwordChangedTime,
      policy: passwordPolicy
    };

    next();
  } catch (error) {
    console.error('Password policy check error:', error);
    res.status(500).json({ error: 'Failed to check password policy' });
  }
};

// Authentication middleware
const authenticateUser = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    
    // Validate credentials with OAM
    const validation = await oamService.validatePassword(username, password);
    
    if (validation.valid) {
      req.session.user = { username, authenticated: true };
      
      // Check if 2FA is required for this user
      let requiresTwoFactor = false;
      if (process.env.TWO_FA_ENABLED === 'true') {
        try {
          const twoFactorStatus = await oamService.getTwoFactorStatus(username);
          requiresTwoFactor = twoFactorStatus.enabled || (process.env.TWO_FA_REQUIRED === 'true');
        } catch (error) {
          // If 2FA status check fails, use default configuration
          requiresTwoFactor = process.env.TWO_FA_REQUIRED === 'true';
        }
      }
      
      res.json({ success: true, message: 'Authentication successful', requiresTwoFactor });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// Routes
app.post('/api/auth/login', authenticateUser);

// Registration endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, oudFlags } = req.body;

    // Validate required fields
    if (!username || !email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Validate password complexity (OIG password policies)
    const passwordValidation = validatePasswordComplexity(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({ error: passwordValidation.message });
    }

    // Create user in OAM
    const userData = {
      username,
      email,
      password,
      firstName,
      lastName,
      organization: process.env.DEFAULT_ORG || 'Default'
    };

    const result = await oamService.createUser(userData);

    // If OUD flags are provided, update them
    if (oudFlags && result.success) {
      try {
        await oamService.updateOUDFlags(username, oudFlags);
      } catch (error) {
        console.error('OUD flags update failed:', error);
        // Continue with registration even if OUD flags fail
      }
    }

    res.json({ success: true, message: 'Registration successful' });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.response?.status === 409) {
      res.status(409).json({ error: 'Username or email already exists' });
    } else {
      res.status(500).json({ error: 'Registration failed' });
    }
  }
});

// Forgot password endpoint
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { username, email } = req.body;

    if (!username || !email) {
      return res.status(400).json({ error: 'Username and email are required' });
    }

    // Initiate password reset through OAM
    await oamService.resetPassword(username, email);

    res.json({ success: true, message: 'Password reset email sent' });
  } catch (error) {
    console.error('Forgot password error:', error);
    // Don't reveal whether user exists for security
    res.json({ success: true, message: 'If the account exists, a password reset email will be sent' });
  }
});

// 2FA Setup endpoint
app.post('/api/auth/2fa/setup', async (req, res) => {
  try {
    const { method } = req.body;
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!method || !['totp', 'sms', 'email'].includes(method)) {
      return res.status(400).json({ error: 'Valid 2FA method required (totp, sms, or email)' });
    }

    // Setup 2FA through OAM Adaptive Authentication Plugin
    const result = await oamService.setupTwoFactorAuth(username, method);

    res.json({ 
      success: true, 
      // OAM Adaptive Auth provides the setup information
      setupData: result.setupData,
      message: '2FA setup initiated via OAM Adaptive Authentication'
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Failed to setup 2FA via OAM Adaptive Authentication' });
  }
});

// 2FA Verification endpoint (for setup)
app.post('/api/auth/2fa/verify-setup', async (req, res) => {
  try {
    const { code, method } = req.body;
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!code) {
      return res.status(400).json({ error: 'Verification code is required' });
    }

    // Verify 2FA through OAM Adaptive Authentication Plugin
    const result = await oamService.verifyTwoFactorAuth(username, code, method);

    res.json({ success: true, message: '2FA enabled successfully via OAM Adaptive Authentication' });
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(400).json({ error: 'Invalid verification code from OAM Adaptive Authentication' });
  }
});

// 2FA Verification endpoint (for login)
app.post('/api/auth/2fa/verify', async (req, res) => {
  try {
    const { code, method } = req.body;
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!code) {
      return res.status(400).json({ error: 'Verification code is required' });
    }

    // Verify 2FA through OAM Adaptive Authentication Plugin
    const result = await oamService.verifyTwoFactorAuth(username, code, method);

    res.json({ success: true, message: '2FA verification successful via OAM Adaptive Authentication' });
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(400).json({ error: 'Invalid verification code from OAM Adaptive Authentication' });
  }
});

// 2FA Resend Code endpoint
app.post('/api/auth/2fa/resend', async (req, res) => {
  try {
    const { method } = req.body;
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Resend 2FA code through OAM Adaptive Authentication Plugin
    await oamService.resendTwoFactorCode(username, method);

    res.json({ success: true, message: 'Verification code resent via OAM Adaptive Authentication' });
  } catch (error) {
    console.error('2FA resend error:', error);
    res.status(500).json({ error: 'Failed to resend verification code via OAM Adaptive Authentication' });
  }
});

// 2FA Status endpoint
app.get('/api/auth/2fa/status', async (req, res) => {
  try {
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Get 2FA status from OAM Adaptive Authentication Plugin
    const status = await oamService.getTwoFactorStatus(username);

    res.json(status);
  } catch (error) {
    console.error('2FA status error:', error);
    res.status(500).json({ error: 'Failed to get 2FA status from OAM Adaptive Authentication' });
  }
});

// 2FA Disable endpoint
app.post('/api/auth/2fa/disable', async (req, res) => {
  try {
    const username = req.session.user?.username;

    if (!username) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Disable 2FA through OAM Adaptive Authentication Plugin
    await oamService.disableTwoFactorAuth(username);

    res.json({ success: true, message: '2FA disabled successfully via OAM Adaptive Authentication' });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ error: 'Failed to disable 2FA via OAM Adaptive Authentication' });
  }
});

app.get('/api/password/status', checkPasswordPolicy, (req, res) => {
  res.json(req.passwordPolicy);
});

app.post('/api/password/change', checkPasswordPolicy, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const username = req.session.user.username;

    // Validate current password
    const validation = await oamService.validatePassword(username, currentPassword);
    if (!validation.valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Change password through OAM
    await oamService.changePassword(username, currentPassword, newPassword);
    
    // Update session to reflect password change
    req.session.user.passwordChanged = true;
    
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/api/auth/status', (req, res) => {
  if (req.session.user) {
    res.json({ authenticated: true, username: req.session.user.username });
  } else {
    res.json({ authenticated: false });
  }
});

// Password policy enforcement middleware
const enforcePasswordPolicy = (req, res, next) => {
  if (req.passwordPolicy && req.passwordPolicy.isExpired) {
    return res.status(403).json({ 
      error: 'Password expired',
      requiresPasswordChange: true,
      daysUntilExpiry: req.passwordPolicy.daysUntilExpiry
    });
  }
  next();
};

// Apply password policy check to protected routes
app.use('/api/protected', checkPasswordPolicy, enforcePasswordPolicy);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
