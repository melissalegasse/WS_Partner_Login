import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Shield, Key, ArrowLeft, RefreshCw, Smartphone, Mail } from 'lucide-react';

interface TwoFactorAuthFormData {
  code: string;
}

const TwoFactorAuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [setupData, setSetupData] = useState<any>(null);
  const [selectedMethod, setSelectedMethod] = useState<'totp' | 'sms' | 'email'>('totp');
  const [phoneNumber, setPhoneNumber] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<TwoFactorAuthFormData>();

  useEffect(() => {
    // Check if this is setup mode or verification mode
    if (location.state?.setupMode) {
      setIsSetupMode(true);
      setupTwoFactor();
    }
  }, [location.state]);

  const setupTwoFactor = async () => {
    try {
      const response = await axios.post('/api/auth/2fa/setup', { method: selectedMethod });
      
      if (response.data.success) {
        // OAM Adaptive Authentication Plugin provides setup data
        setSetupData(response.data.setupData);
        
        if (selectedMethod === 'sms') {
          toast.success('SMS verification code sent via OAM Adaptive Authentication');
        } else if (selectedMethod === 'email') {
          toast.success('Email verification code sent via OAM Adaptive Authentication');
        } else if (selectedMethod === 'totp') {
          toast.success('TOTP setup initiated via OAM Adaptive Authentication');
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to setup 2FA via OAM Adaptive Authentication');
    }
  };

  const onSubmit = async (data: TwoFactorAuthFormData) => {
    setIsLoading(true);
    try {
      const endpoint = isSetupMode ? '/api/auth/2fa/verify-setup' : '/api/auth/2fa/verify';
      const response = await axios.post(endpoint, {
        code: data.code,
        method: selectedMethod
      });
      
      if (response.data.success) {
        if (isSetupMode) {
          toast.success('2FA enabled successfully via OAM Adaptive Authentication!');
          navigate('/dashboard');
        } else {
          toast.success('2FA verification successful via OAM Adaptive Authentication!');
          navigate('/dashboard');
        }
      } else {
        toast.error(response.data.error || 'Invalid verification code');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || '2FA verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const resendCode = async () => {
    try {
      const response = await axios.post('/api/auth/2fa/resend', { method: selectedMethod });
      if (response.data.success) {
        toast.success('Verification code resent successfully via OAM Adaptive Authentication');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to resend code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-primary-100">
            <Shield className="h-8 w-8 text-primary-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {isSetupMode ? 'Setup Two-Factor Authentication' : 'Two-Factor Authentication'}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {isSetupMode 
              ? 'OAM Adaptive Authentication Plugin will generate your PIN'
              : 'Enter your verification code to continue'
            }
          </p>
        </div>

        {isSetupMode && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Choose 2FA Method</h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => { setSelectedMethod('totp'); setupTwoFactor(); }}
                className={`w-full flex items-center p-4 border rounded-lg ${
                  selectedMethod === 'totp' ? 'border-primary-500 bg-primary-50' : 'border-gray-300'
                }`}
              >
                <Smartphone className="h-6 w-6 text-primary-600 mr-3" />
                <div className="text-left">
                  <div className="font-medium">Authenticator App (TOTP)</div>
                  <div className="text-sm text-gray-600">OAM Adaptive Authentication Plugin generates PIN</div>
                </div>
              </button>
              
              <button
                type="button"
                onClick={() => { setSelectedMethod('sms'); setupTwoFactor(); }}
                className={`w-full flex items-center p-4 border rounded-lg ${
                  selectedMethod === 'sms' ? 'border-primary-500 bg-primary-50' : 'border-gray-300'
                }`}
              >
                <Smartphone className="h-6 w-6 text-primary-600 mr-3" />
                <div className="text-left">
                  <div className="font-medium">SMS</div>
                  <div className="text-sm text-gray-600">OAM Adaptive Authentication Plugin sends PIN via SMS</div>
                </div>
              </button>
              
              <button
                type="button"
                onClick={() => { setSelectedMethod('email'); setupTwoFactor(); }}
                className={`w-full flex items-center p-4 border rounded-lg ${
                  selectedMethod === 'email' ? 'border-primary-500 bg-primary-50' : 'border-gray-300'
                }`}
              >
                <Mail className="h-6 w-6 text-primary-600 mr-3" />
                <div className="text-left">
                  <div className="font-medium">Email</div>
                  <div className="text-sm text-gray-600">OAM Adaptive Authentication Plugin sends PIN via Email</div>
                </div>
              </button>
            </div>

            {selectedMethod === 'sms' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            )}

            {setupData && selectedMethod === 'totp' && (
              <div className="mt-4 p-4 bg-blue-50 rounded-md">
                <h4 className="font-medium text-blue-900 mb-2">OAM Adaptive Authentication Setup</h4>
                <p className="text-xs text-blue-700 mb-3">
                  The OAM Adaptive Authentication Plugin has generated your TOTP secret. 
                  Use your authenticator app to scan or manually enter the information provided by OAM.
                </p>
                {setupData.qrCodeUrl && (
                  <div className="flex justify-center mb-4">
                    <img src={setupData.qrCodeUrl} alt="OAM QR Code" className="w-48 h-48" />
                  </div>
                )}
                {setupData.secret && (
                  <div className="bg-white p-2 rounded border border-blue-200">
                    <p className="text-xs text-gray-600 mb-1">Secret Key:</p>
                    <code className="text-sm font-mono">{setupData.secret}</code>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
              Verification Code (PIN from OAM Adaptive Authentication)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key className="h-5 w-5 text-gray-400" />
              </div>
              <input
                {...register('code', { 
                  required: 'Verification code is required',
                  pattern: {
                    value: /^\d{6}$/,
                    message: 'Code must be 6 digits'
                  }
                })}
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="appearance-none block w-full px-3 py-2 pl-10 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm text-center text-2xl tracking-widest"
                placeholder="000000"
              />
            </div>
            {errors.code && (
              <p className="mt-1 text-sm text-red-600">{errors.code.message}</p>
            )}
          </div>

          {!isSetupMode && (
            <button
              type="button"
              onClick={resendCode}
              className="w-full flex items-center justify-center text-sm text-primary-600 hover:text-primary-500"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Resend Code via OAM Adaptive Authentication
            </button>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                isSetupMode ? 'Enable 2FA' : 'Verify'
              )}
            </button>
          </div>

          {!isSetupMode && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex items-center justify-center text-sm text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Login
              </button>
            </div>
          )}
        </form>

        <div className="bg-blue-50 rounded-md p-4">
          <h4 className="text-sm font-medium text-blue-900 mb-2">OAM Adaptive Authentication Plugin</h4>
          <p className="text-xs text-blue-700">
            This 2FA system is powered by Oracle Access Manager's Adaptive Authentication Plugin, 
            which generates and manages your verification PIN securely.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TwoFactorAuthPage;

