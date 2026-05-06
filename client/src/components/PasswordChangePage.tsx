import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, AlertTriangle, CheckCircle, Clock, Shield } from 'lucide-react';

interface PasswordChangeFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const PasswordChangePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, passwordPolicy, changePassword, isAuthenticated } = useAuth();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [forceChange, setForceChange] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<PasswordChangeFormData>();

  const newPassword = watch('newPassword');

  useEffect(() => {
    // Check if this is a forced password change
    if (location.state?.forceChange || passwordPolicy?.isExpired) {
      setForceChange(true);
    }
  }, [location.state, passwordPolicy]);

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: '', color: '' };
    
    let strength = 0;
    const checks = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      numbers: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };

    strength = Object.values(checks).filter(Boolean).length;

    const levels = [
      { strength: 0, label: 'Very Weak', color: 'bg-red-500' },
      { strength: 1, label: 'Weak', color: 'bg-red-400' },
      { strength: 2, label: 'Fair', color: 'bg-yellow-500' },
      { strength: 3, label: 'Good', color: 'bg-blue-500' },
      { strength: 4, label: 'Strong', color: 'bg-green-500' },
      { strength: 5, label: 'Very Strong', color: 'bg-green-600' }
    ];

    return levels[strength];
  };

  const onSubmit = async (data: PasswordChangeFormData) => {
    setIsLoading(true);
    try {
      const result = await changePassword(data.currentPassword, data.newPassword);
      if (result.success) {
        toast.success('Password changed successfully!');
        if (forceChange) {
          navigate('/dashboard');
        } else {
          navigate(-1); // Go back to previous page
        }
      } else {
        toast.error(result.error || 'Password change failed');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(newPassword || '');

  const getAlertVariant = () => {
    if (passwordPolicy?.isExpired) return 'danger';
    if (passwordPolicy?.shouldPrompt) return 'warning';
    return 'info';
  };

  const getAlertMessage = () => {
    if (passwordPolicy?.isExpired) {
      return `Your password has expired. You must change it to continue accessing the system.`;
    }
    if (passwordPolicy?.shouldPrompt) {
      return `Your password will expire in ${passwordPolicy.daysUntilExpiry} days. Consider changing it now to avoid interruption.`;
    }
    return 'You can change your password here for enhanced security.';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-primary-100">
            <Shield className="h-6 w-6 text-primary-600" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Change Password
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {forceChange ? 'Password change required' : 'Update your password'}
          </p>
        </div>

        {/* Password Status Alert */}
        <div className={`mb-6 p-4 rounded-md ${
          getAlertVariant() === 'danger' ? 'bg-red-50 border border-red-200' :
          getAlertVariant() === 'warning' ? 'bg-yellow-50 border border-yellow-200' :
          'bg-blue-50 border border-blue-200'
        }`}>
          <div className="flex">
            <div className="flex-shrink-0">
              {getAlertVariant() === 'danger' && <AlertTriangle className="h-5 w-5 text-red-400" />}
              {getAlertVariant() === 'warning' && <Clock className="h-5 w-5 text-yellow-400" />}
              {getAlertVariant() === 'info' && <CheckCircle className="h-5 w-5 text-blue-400" />}
            </div>
            <div className="ml-3">
              <p className={`text-sm ${
                getAlertVariant() === 'danger' ? 'text-red-700' :
                getAlertVariant() === 'warning' ? 'text-yellow-700' :
                'text-blue-700'
              }`}>
                {getAlertMessage()}
              </p>
              {passwordPolicy && (
                <p className={`text-xs mt-1 ${
                  getAlertVariant() === 'danger' ? 'text-red-600' :
                  getAlertVariant() === 'warning' ? 'text-yellow-600' :
                  'text-blue-600'
                }`}>
                  Last changed: {new Date(passwordPolicy.lastPasswordChange).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          {/* Current Password */}
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
              Current Password
            </label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                {...register('currentPassword', { required: 'Current password is required' })}
                type={showCurrentPassword ? 'text' : 'password'}
                className="appearance-none block w-full px-3 py-2 pl-10 pr-10 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Enter current password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            {errors.currentPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.currentPassword.message}</p>
            )}
          </div>

          {/* New Password */}
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
              New Password
            </label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                {...register('newPassword', { 
                  required: 'New password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' }
                })}
                type={showNewPassword ? 'text' : 'password'}
                className="appearance-none block w-full px-3 py-2 pl-10 pr-10 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Enter new password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            {errors.newPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.newPassword.message}</p>
            )}

            {/* Password Strength Indicator */}
            {newPassword && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">Password Strength</span>
                  <span className="text-xs font-medium text-gray-900">{passwordStrength.label}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                    style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Password Requirements */}
            <div className="mt-2 text-xs text-gray-600">
              <p>Password must contain:</p>
              <ul className="mt-1 space-y-1">
                <li className="flex items-center">
                  <span className={newPassword && newPassword.length >= 8 ? 'text-green-600' : 'text-gray-400'}>
                    ✓
                  </span>
                  At least 8 characters
                </li>
                <li className="flex items-center">
                  <span className={newPassword && /[A-Z]/.test(newPassword) ? 'text-green-600' : 'text-gray-400'}>
                    ✓
                  </span>
                  One uppercase letter
                </li>
                <li className="flex items-center">
                  <span className={newPassword && /[a-z]/.test(newPassword) ? 'text-green-600' : 'text-gray-400'}>
                    ✓
                  </span>
                  One lowercase letter
                </li>
                <li className="flex items-center">
                  <span className={newPassword && /\d/.test(newPassword) ? 'text-green-600' : 'text-gray-400'}>
                    ✓
                  </span>
                  One number
                </li>
                <li className="flex items-center">
                  <span className={newPassword && /[!@#$%^&*(),.?":{}|<>]/.test(newPassword) ? 'text-green-600' : 'text-gray-400'}>
                    ✓
                  </span>
                  One special character
                </li>
              </ul>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
              Confirm New Password
            </label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                {...register('confirmPassword', { 
                  required: 'Please confirm your password',
                  validate: value => value === newPassword || 'Passwords do not match'
                })}
                type={showConfirmPassword ? 'text' : 'password'}
                className="appearance-none block w-full px-3 py-2 pl-10 pr-10 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Confirm new password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                'Change Password'
              )}
            </button>
            
            {!forceChange && (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default PasswordChangePage;
