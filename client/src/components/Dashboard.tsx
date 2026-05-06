import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import axios from 'axios';
import { User, Lock, Clock, AlertTriangle, LogOut, Shield, Smartphone, ToggleLeft, ToggleRight, Settings } from 'lucide-react';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, passwordPolicy, logout, isAuthenticated } = useAuth();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorMethod, setTwoFactorMethod] = useState<'totp' | 'sms' | 'email' | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Check if password change is required
    if (passwordPolicy?.isExpired) {
      navigate('/password-change', { state: { forceChange: true } });
      return;
    }

    // Fetch 2FA status
    fetchTwoFactorStatus();
  }, [isAuthenticated, passwordPolicy, navigate]);

  const fetchTwoFactorStatus = async () => {
    try {
      const response = await axios.get('/api/auth/2fa/status');
      setTwoFactorEnabled(response.data.enabled);
      setTwoFactorMethod(response.data.method);
    } catch (error) {
      console.error('Failed to fetch 2FA status:', error);
    }
  };

  const toggleTwoFactor = async () => {
    if (twoFactorEnabled) {
      // Disable 2FA
      try {
        setIsLoading(true);
        await axios.post('/api/auth/2fa/disable');
        setTwoFactorEnabled(false);
        setTwoFactorMethod(null);
        toast.success('2FA disabled successfully');
      } catch (error) {
        toast.error('Failed to disable 2FA');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Enable 2FA - navigate to setup page
      navigate('/2fa', { state: { setupMode: true } });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const getPasswordStatusColor = () => {
    if (passwordPolicy?.isExpired) return 'text-red-600 bg-red-100';
    if (passwordPolicy?.shouldPrompt) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  const getPasswordStatusIcon = () => {
    if (passwordPolicy?.isExpired) return <AlertTriangle className="h-5 w-5" />;
    if (passwordPolicy?.shouldPrompt) return <Clock className="h-5 w-5" />;
    return <Shield className="h-5 w-5" />;
  };

  const getPasswordStatusText = () => {
    if (passwordPolicy?.isExpired) return 'Expired';
    if (passwordPolicy?.shouldPrompt) return `Expires in ${passwordPolicy.daysUntilExpiry} days`;
    return 'Good';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-primary-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">Secure Portal</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <User className="h-5 w-5 text-gray-400" />
                <span className="text-sm font-medium text-gray-700">{user?.username}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Welcome Section */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Welcome, {user?.username}!</h2>
              <p className="text-sm text-gray-600">
                This is your secure dashboard. Your authentication is managed by Oracle Access Manager 12c.
              </p>
            </div>
          </div>

          {/* Password Status Card */}
          <div className="mt-6 bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Password Status</h3>
                <button
                  onClick={() => navigate('/password-change')}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  <Lock className="h-4 w-4 mr-1" />
                  Change Password
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${getPasswordStatusColor()}`}>
                      {getPasswordStatusIcon()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Status</p>
                      <p className="text-sm text-gray-600">{getPasswordStatusText()}</p>
                    </div>
                  </div>
                </div>

                {passwordPolicy && (
                  <div className="border-t border-gray-200 pt-4">
                    <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Last Changed</dt>
                        <dd className="mt-1 text-sm text-gray-900">
                          {new Date(passwordPolicy.lastPasswordChange).toLocaleDateString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Days Since Change</dt>
                        <dd className="mt-1 text-sm text-gray-900">{passwordPolicy.daysSinceChange}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Policy Warning</dt>
                        <dd className="mt-1 text-sm text-gray-900">Day {passwordPolicy.warningDays}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Policy Expiry</dt>
                        <dd className="mt-1 text-sm text-gray-900">Day {passwordPolicy.passwordExpiryDays}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2FA Status Card */}
          <div className="mt-6 bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Two-Factor Authentication</h3>
                <button
                  onClick={toggleTwoFactor}
                  disabled={isLoading}
                  className={`inline-flex items-center px-3 py-2 border text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 ${
                    twoFactorEnabled
                      ? 'border-red-300 text-red-700 bg-red-50 hover:bg-red-100'
                      : 'border-green-300 text-green-700 bg-green-50 hover:bg-green-100'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-1"></div>
                  ) : twoFactorEnabled ? (
                    <ToggleLeft className="h-4 w-4 mr-1" />
                  ) : (
                    <ToggleRight className="h-4 w-4 mr-1" />
                  )}
                  {twoFactorEnabled ? 'Disable' : 'Enable'}
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${twoFactorEnabled ? 'text-green-600 bg-green-100' : 'text-gray-600 bg-gray-100'}`}>
                      <Smartphone className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Status</p>
                      <p className="text-sm text-gray-600">{twoFactorEnabled ? 'Enabled' : 'Disabled'}</p>
                    </div>
                  </div>
                </div>

                {twoFactorEnabled && twoFactorMethod && (
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Method</dt>
                        <dd className="mt-1 text-sm text-gray-900 uppercase">{twoFactorMethod}</dd>
                      </div>
                      <div className="flex items-center text-green-600">
                        <Shield className="h-5 w-5 mr-2" />
                        <span className="text-sm font-medium">Protected</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Lock className="h-8 w-8 text-primary-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Security</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      Manage your password and security settings
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <button
                    onClick={() => navigate('/password-change')}
                    className="text-sm font-medium text-primary-600 hover:text-primary-500"
                  >
                    Update Password &rarr;
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <User className="h-8 w-8 text-primary-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Profile</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      View and update your user profile information
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <button className="text-sm font-medium text-primary-600 hover:text-primary-500">
                    View Profile &rarr;
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Shield className="h-8 w-8 text-primary-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Authentication</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      Oracle Access Manager 12c integration
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <button className="text-sm font-medium text-primary-600 hover:text-primary-500">
                    Learn More &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
