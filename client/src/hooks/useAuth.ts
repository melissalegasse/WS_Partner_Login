import { useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  username: string;
  authenticated: boolean;
}

interface PasswordPolicy {
  daysSinceChange: number;
  daysUntilExpiry: number;
  isExpired: boolean;
  shouldPrompt: boolean;
  passwordExpiryDays: number;
  warningDays: number;
  lastPasswordChange: string;
  policy: any;
}

export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [passwordPolicy, setPasswordPolicy] = useState<PasswordPolicy | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await axios.get('/api/auth/status');
      if (response.data.authenticated) {
        setIsAuthenticated(true);
        setUser({ username: response.data.username, authenticated: true });
        await fetchPasswordPolicy();
      }
    } catch (error) {
      console.error('Auth status check failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPasswordPolicy = async () => {
    try {
      const response = await axios.get('/api/password/status');
      setPasswordPolicy(response.data);
    } catch (error) {
      console.error('Failed to fetch password policy:', error);
    }
  };

  const login = async (username: string, password: string) => {
    try {
      const response = await axios.post('/api/auth/login', { username, password });
      if (response.data.success) {
        setIsAuthenticated(true);
        setUser({ username, authenticated: true });
        await fetchPasswordPolicy();
        return { success: true, requiresTwoFactor: response.data.requiresTwoFactor || false };
      }
      return { success: false, error: 'Login failed' };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    }
  };

  const logout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      setPasswordPolicy(null);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      const response = await axios.post('/api/password/change', {
        currentPassword,
        newPassword
      });
      
      if (response.data.success) {
        await fetchPasswordPolicy(); // Refresh password policy
        return { success: true };
      }
      return { success: false, error: 'Password change failed' };
    } catch (error: any) {
      return { 
        success: false, 
        error: error.response?.data?.error || 'Password change failed' 
      };
    }
  };

  return {
    isAuthenticated,
    user,
    passwordPolicy,
    loading,
    login,
    logout,
    changePassword,
    refreshPasswordPolicy: fetchPasswordPolicy
  };
};
