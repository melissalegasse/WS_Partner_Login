# Oracle Access Manager 12c Password Management System - Technical Specification

## 1. Project Overview

### 1.1 Purpose
Develop a comprehensive sign on page & registartion page with a forgot password feature and a 90 day change password for OAM external users branded with the [attached CSS file](https://vanilla.delldesignsystem.com/2.51.0/index.html?path=/docs/utilities-dsfilter--page) system integrated with Oracle Access Manager 14c on containterization that enforces OIG password policies with a way to edit flag variables in OUD after registration page 

### 1.2 Key Requirements
- **76-day Warning System**: Prompt users to change password starting day 76
- **90-day Mandatory Change**: Force password change after day 90
- **OAM 12c Integration**: Seamless integration with Oracle Access Manager REST APIs
- **Modern UI**: Responsive, accessible web interface
- **Security**: Enterprise-grade security measures

## 2. System Architecture

### 2.1 High-Level Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Browser  │    │  Node.js API   │    │ Oracle Access   │
│   (React UI)   │◄──►│   (Express)    │◄──►│ Manager 12c    │
│                │    │                │    │   (REST API)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 2.2 Technology Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS, React Hook Form
- **Backend**: Node.js, Express.js, Session Management
- **Authentication**: Oracle Access Manager 12c REST APIs
- **Security**: Helmet.js, Rate Limiting, CORS, HTTPS

## 3. Functional Requirements

### 3.1 Authentication Flow
1. **User Login**
   - Input validation (username/password)
   - OAM credential validation
   - Session creation
   - Password policy status check

2. **Session Management**
   - Secure cookie-based sessions
   - Automatic timeout handling
   - Logout functionality

### 3.2 Password Policy Enforcement

#### 3.2.1 Timeline Logic
```
Day 0: Password changed successfully
Days 1-75: Normal operation (no warnings)
Days 76-89: Warning period (user can choose to change or continue)
Day 90+: Password expired (forced change required)
```

#### 3.2.2 Warning States
- **Green Status**: Password valid (Days 0-75)
- **Yellow Status**: Warning period (Days 76-89)
- **Red Status**: Expired (Day 90+)

### 3.3 Password Change Workflow

#### 3.3.1 User Experience
1. **Warning Period (Days 76-89)**
   - Show warning banner with days remaining
   - Provide "Change Now" button
   - Allow user to continue without changing
   - Send reminder notifications

2. **Expired Period (Day 90+)**
   - Force redirect to password change page
   - Block access to other features
   - Require password change before proceeding

#### 3.3.2 Password Validation
- **Minimum Length**: 8 characters
- **Complexity Requirements**:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character
- **Real-time Strength Indicator**: Visual feedback on password complexity

## 4. Technical Specifications

### 4.1 Oracle Access Manager 12c Integration

#### 4.1.1 Required OAM APIs
```javascript
// Authentication
POST /oam/services/api/v1/users/{username}/validatePassword

// Password Policy
GET /oam/services/api/v1/users/{username}/passwordPolicy

// Password Change
POST /oam/services/api/v1/users/{username}/changePassword

// User Information
GET /oam/services/api/v1/users/{username}
```

#### 4.1.2 Authentication Methods
- HTTP Basic Auth
- SAML 2.0 Bearer Token
- JWT Token
- SSL Certificate Validation

#### 4.1.3 Configuration Requirements
```env
OAM_BASE_URL=https://your-oam-server.com:14100
OAM_USERNAME=admin
OAM_PASSWORD=admin_password
OAM_CERT_PATH=/path/to/oam/certificate.crt
```

### 4.2 Backend API Specification

#### 4.2.1 Authentication Endpoints
```
POST /api/auth/login
Request: { username, password }
Response: { success: boolean, message: string }

POST /api/auth/logout
Request: {}
Response: { success: boolean, message: string }

GET /api/auth/status
Response: { authenticated: boolean, username?: string }
```

#### 4.2.2 Password Management Endpoints
```
GET /api/password/status
Response: {
  daysSinceChange: number,
  daysUntilExpiry: number,
  isExpired: boolean,
  shouldPrompt: boolean,
  passwordExpiryDays: number,
  warningDays: number,
  lastPasswordChange: string,
  policy: object
}

POST /api/password/change
Request: { currentPassword, newPassword }
Response: { success: boolean, message: string }
```

### 4.3 Frontend Components

#### 4.3.1 Page Structure
```
/login - Authentication page
/password-change - Password change interface
/dashboard - User portal with password status
/ - Root redirect based on auth status
```

#### 4.3.2 Component Hierarchy
```
App
├── LoginPage
├── PasswordChangePage
├── Dashboard
└── useAuth (Custom Hook)
```

## 5. Security Requirements

### 5.1 Application Security
- **HTTPS Required**: All production traffic over TLS
- **Session Security**: HTTP-only, secure cookies
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Input Validation**: Server-side validation for all inputs
- **CSRF Protection**: Cross-site request forgery prevention

### 5.2 Password Security
- **No Password Storage**: Never store passwords in application
- **Secure Transmission**: Always use HTTPS for password transmission
- **Password Policy Enforcement**: Both client and server validation
- **Audit Logging**: Log all password change attempts

### 5.3 OAM Integration Security
- **Certificate Validation**: Verify OAM server certificates
- **API Authentication**: Secure OAM API credentials
- **Error Handling**: Secure error messages without information disclosure

## 6. User Experience Requirements

### 6.1 Interface Design
- **Responsive Design**: Mobile-first approach
- **Accessibility**: WCAG 2.1 AA compliance
- **Progressive Enhancement**: Works without JavaScript
- **Browser Support**: Modern browsers (Chrome, Firefox, Safari, Edge)

### 6.2 User Feedback
- **Real-time Validation**: Instant password strength feedback
- **Clear Messaging**: Easy-to-understand error messages
- **Visual Indicators**: Color-coded status indicators
- **Loading States**: Progress indicators for async operations

### 6.3 Error Handling
- **Graceful Degradation**: Handle network failures
- **User-friendly Messages**: Clear, actionable error messages
- **Recovery Options**: Alternative actions when possible
- **Logging**: Comprehensive error tracking

## 7. Performance Requirements

### 7.1 Response Times
- **Page Load**: < 2 seconds
- **API Response**: < 500ms
- **Password Validation**: < 200ms
- **OAM Integration**: < 1 second

### 7.2 Scalability
- **Concurrent Users**: Support 1000+ simultaneous users
- **Database Connections**: Efficient connection pooling
- **Memory Usage**: < 512MB per instance
- **CPU Usage**: < 70% average load

## 8. Deployment Requirements

### 8.1 Environment Configuration
```env
# Production Environment
NODE_ENV=production
APP_PORT=3001
SESSION_SECRET=production-secret-key
JWT_SECRET=production-jwt-secret

# Oracle Access Manager
OAM_BASE_URL=https://oam.company.com:14100
OAM_USERNAME=oam-admin
OAM_PASSWORD=secure-password
OAM_CERT_PATH=/etc/ssl/certs/oam.crt

# Password Policy
PASSWORD_EXPIRY_DAYS=90
PASSWORD_WARNING_DAYS=76
```

### 8.2 Infrastructure Requirements
- **Load Balancer**: For high availability
- **SSL Termination**: At load balancer level
- **Monitoring**: Application and infrastructure monitoring
- **Backup**: Regular database and configuration backups

## 9. Testing Requirements

### 9.1 Unit Testing
- **Backend**: API endpoint testing
- **Frontend**: Component testing
- **Integration**: OAM API integration testing
- **Coverage**: > 80% code coverage

### 9.2 End-to-End Testing
- **User Workflows**: Complete user journey testing
- **Password Scenarios**: All password policy states
- **Browser Testing**: Cross-browser compatibility
- **Mobile Testing**: Responsive design validation

### 9.3 Security Testing
- **Penetration Testing**: Security vulnerability assessment
- **OWASP Top 10**: Address common vulnerabilities
- **Authentication Testing**: Verify secure authentication
- **Session Management**: Test session security

## 10. Compliance Requirements

### 10.1 Regulatory Compliance
- **GDPR**: Data protection compliance
- **SOX**: Financial industry compliance
- **HIPAA**: Healthcare compliance (if applicable)
- **PCI DSS**: Payment card compliance (if applicable)

### 10.2 Audit Requirements
- **Access Logs**: Complete audit trail
- **Password Changes**: All change attempts logged
- **Failed Logins**: Track security events
- **Data Retention**: Comply with retention policies

## 11. Maintenance Requirements

### 11.1 Monitoring
- **Application Health**: Real-time health checks
- **Performance Metrics**: Response time monitoring
- **Error Rates**: Track error frequencies
- **User Activity**: Monitor usage patterns

### 11.2 Updates
- **Security Patches**: Regular security updates
- **Dependency Updates**: Keep dependencies current
- **OAM Integration**: Maintain compatibility with OAM updates
- **Feature Updates**: Planned feature enhancements

## 12. Documentation Requirements

### 12.1 Technical Documentation
- **API Documentation**: Complete API reference
- **Deployment Guide**: Step-by-step deployment instructions
- **Configuration Guide**: Detailed configuration options
- **Troubleshooting Guide**: Common issues and solutions

### 12.2 User Documentation
- **User Guide**: Step-by-step user instructions
- **FAQ**: Common questions and answers
- **Support Contact**: Help and support information
- **Training Materials**: User training resources

## 13. Success Criteria

### 13.1 Functional Success
- ✅ Users can authenticate with OAM credentials
- ✅ Password warnings appear at day 76
- ✅ Password changes are enforced at day 90
- ✅ Password strength validation works correctly
- ✅ All OAM integrations function properly

### 13.2 Non-Functional Success
- ✅ System handles 1000+ concurrent users
- ✅ Response times meet requirements
- ✅ Security requirements are satisfied
- ✅ System is reliable (99.9% uptime)
- ✅ User experience meets expectations

## 14. Risk Assessment

### 14.1 Technical Risks
- **OAM API Changes**: Mitigation with abstraction layer
- **SSL Certificate Issues**: Mitigation with monitoring
- **Performance Bottlenecks**: Mitigation with load testing
- **Security Vulnerabilities**: Mitigation with regular audits

### 14.2 Business Risks
- **User Adoption**: Mitigation with training and support
- **Compliance Issues**: Mitigation with regular audits
- **Downtime**: Mitigation with high availability design
- **Data Loss**: Mitigation with regular backups

## 15. Project Timeline

### 15.1 Development Phases
- **Phase 1**: Core authentication and OAM integration (2 weeks)
- **Phase 2**: Password policy enforcement (1 week)
- **Phase 3**: UI/UX development (1 week)
- **Phase 4**: Testing and security review (1 week)
- **Phase 5**: Deployment and documentation (1 week)

### 15.2 Milestones
- **Week 2**: Basic OAM integration complete
- **Week 3**: Password policy enforcement working
- **Week 4**: UI complete and responsive
- **Week 5**: Security testing passed
- **Week 6**: Production deployment ready

---

This specification provides a comprehensive blueprint for implementing the Oracle Access Manager 12c password management system with all required features, security measures, and operational considerations.
