import { useState, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { login } from '../store/slices/authSlice';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser, FiLock, FiShield, FiKey } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useBranding } from '../contexts/BrandingContext';
import { useTheme } from '../contexts/ThemeContext';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState('login'); // 'login' | 'totp' | 'backup'
  const [totpData, setTotpData] = useState({ userId: null });
  const [totpCode, setTotpCode] = useState(['', '', '', '', '', '']);
  const [backupCode, setBackupCode] = useState('');
  const totpRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { branding } = useBranding();
  const { currentTheme } = useTheme();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        if (data.requireTOTP) {
          setTotpData({ userId: data.userId });
          setStep('totp');
          toast.info('يرجى إدخال رمز المصادقة الثنائية');
        } else {
          completeLogin(data);
        }
      } else {
        toast.error(data.message || 'اسم المستخدم أو كلمة المرور غير صحيحة');
      }
    } catch (error) {
      console.error('خطأ في تسجيل الدخول:', error);
      toast.error('حدث خطأ في الاتصال بالسيرفر');
    } finally {
      setIsLoading(false);
    }
  };

  const completeLogin = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('auth', JSON.stringify({
      isAuthenticated: true,
      user: data.user,
      role: data.user?.role || 'admin',
      token: data.token
    }));
    dispatch(login({ 
      user: { name: data.user?.name || 'المستخدم', username: data.user?.username }, 
      role: data.user?.role || 'admin',
      token: data.token
    }));
    toast.success('تم تسجيل الدخول بنجاح!');
    setTimeout(() => navigate('/'), 100);
  };

  const handleTotpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    
    const newCode = [...totpCode];
    newCode[index] = value.slice(-1);
    setTotpCode(newCode);
    
    if (value && index < 5) {
      totpRefs[index + 1].current?.focus();
    }
  };

  const handleTotpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !totpCode[index] && index > 0) {
      totpRefs[index - 1].current?.focus();
    }
  };

  const handleTotpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData.length > 0) {
      const newCode = pastedData.split('').concat(['', '', '', '', '', '']).slice(0, 6);
      setTotpCode(newCode);
      totpRefs[Math.min(pastedData.length, 5)].current?.focus();
    }
  };

  const verifyTOTP = async () => {
    const code = totpCode.join('');
    if (code.length !== 6) {
      toast.error('الرجاء إدخال رمز المصادقة كاملاً (6 أرقام)');
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/verify-totp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: totpData.userId, totpCode: code }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        completeLogin(data);
      } else {
        toast.error(data.message || 'رمز المصادقة غير صحيح');
        setTotpCode(['', '', '', '', '', '']);
        totpRefs[0].current?.focus();
      }
    } catch (error) {
      toast.error('حدث خطأ في التحقق');
    } finally {
      setIsLoading(false);
    }
  };

  const useBackupCode = async () => {
    if (!backupCode.trim()) {
      toast.error('الرجاء إدخال رمز الاسترداد');
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/totp/use-backup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: totpData.userId, backupCode: backupCode.trim() }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.warning(`تبقى ${data.remainingBackupCodes} رموز استرداد`);
        completeLogin(data);
      } else {
        toast.error(data.message || 'رمز الاسترداد غير صحيح');
      }
    } catch (error) {
      toast.error('حدث خطأ');
    } finally {
      setIsLoading(false);
    }
  };

  // التحقق التلقائي عند إكمال الرمز
  useEffect(() => {
    if (step === 'totp' && totpCode.every(d => d !== '')) {
      verifyTOTP();
    }
  }, [totpCode, step]);

  const companyName = branding?.company_name || 'نظام إدارة السائقين';
  const companySlogan = branding?.company_slogan || 'قم بتسجيل الدخول للمتابعة';
  const logo = branding?.logo;

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 overflow-auto ${
      currentTheme === 'dark' 
        ? 'bg-gradient-to-br from-gray-900 to-gray-800' 
        : 'bg-gradient-to-br from-primary-500 to-primary-700'
    }`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl shadow-2xl p-8 w-full max-w-md my-8 ${
          currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}
      >
        <div className="text-center mb-8">
          {logo && <img src={logo} alt="Logo" className="h-16 mx-auto mb-4" />}
          <h1 className={`text-3xl font-bold mb-2 ${currentTheme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
            {companyName}
          </h1>
          <p className={currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
            {step === 'login' ? companySlogan : step === 'totp' ? 'أدخل رمز المصادقة الثنائية' : 'أدخل رمز الاسترداد'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'login' && (
            <motion.form
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              <div>
                <label className={`block text-sm font-medium mb-2 ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                  اسم المستخدم
                </label>
                <div className="relative">
                  <FiUser className="absolute right-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    value={credentials.username}
                    onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                    className={`input-field pr-10 ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    placeholder="اسم المستخدم"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>
              
              <div>
                <label className={`block text-sm font-medium mb-2 ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                  كلمة المرور
                </label>
                <div className="relative">
                  <FiLock className="absolute right-3 top-3 text-gray-400" />
                  <input
                    type="password"
                    value={credentials.password}
                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                    className={`input-field pr-10 ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                    placeholder="كلمة المرور"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>
              
              <button 
                type="submit" 
                className="w-full btn-primary py-3 text-lg font-semibold disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? 'جاري التحقق...' : 'تسجيل الدخول'}
              </button>
            </motion.form>
          )}

          {step === 'totp' && (
            <motion.div
              key="totp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                  currentTheme === 'dark' ? 'bg-green-900/50' : 'bg-green-100'
                }`}>
                  <FiShield className={`text-3xl ${currentTheme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                </div>
                <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                  افتح تطبيق Google Authenticator
                </p>
                <p className={`text-sm mt-1 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  وأدخل الرمز المكون من 6 أرقام
                </p>
              </div>

              <div className="flex justify-center gap-2" dir="ltr">
                {totpCode.map((digit, index) => (
                  <input
                    key={index}
                    ref={totpRefs[index]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleTotpChange(index, e.target.value)}
                    onKeyDown={(e) => handleTotpKeyDown(index, e)}
                    onPaste={handleTotpPaste}
                    className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${
                      currentTheme === 'dark' 
                        ? 'bg-gray-700 border-gray-600 text-white' 
                        : 'bg-white border-gray-300 text-gray-800'
                    }`}
                    disabled={isLoading}
                  />
                ))}
              </div>

              <button 
                onClick={verifyTOTP}
                className="w-full btn-primary py-3 text-lg font-semibold disabled:opacity-50"
                disabled={isLoading || totpCode.join('').length !== 6}
              >
                {isLoading ? 'جاري التحقق...' : 'تأكيد'}
              </button>

              <div className="text-center">
                <button
                  onClick={() => setStep('backup')}
                  className={`inline-flex items-center gap-2 text-sm ${
                    currentTheme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'
                  }`}
                >
                  <FiKey />
                  استخدام رمز الاسترداد
                </button>
              </div>

              <button
                onClick={() => { setStep('login'); setTotpCode(['', '', '', '', '', '']); }}
                className={`w-full py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-800'}`}
              >
                ← العودة لتسجيل الدخول
              </button>
            </motion.div>
          )}

          {step === 'backup' && (
            <motion.div
              key="backup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                  currentTheme === 'dark' ? 'bg-yellow-900/50' : 'bg-yellow-100'
                }`}>
                  <FiKey className={`text-3xl ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`} />
                </div>
                <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                  أدخل أحد رموز الاسترداد
                </p>
              </div>

              <input
                type="text"
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                className={`w-full text-center text-xl font-mono tracking-widest py-3 rounded-xl border-2 focus:outline-none focus:ring-2 focus:ring-yellow-500 ${
                  currentTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300 text-gray-800'
                }`}
                placeholder="XXXXXXXX"
                disabled={isLoading}
              />

              <button 
                onClick={useBackupCode}
                className="w-full btn-primary py-3 text-lg font-semibold disabled:opacity-50"
                disabled={isLoading || !backupCode.trim()}
              >
                {isLoading ? 'جاري التحقق...' : 'استخدام الرمز'}
              </button>

              <button
                onClick={() => { setStep('totp'); setBackupCode(''); }}
                className={`w-full py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-800'}`}
              >
                ← العودة لرمز المصادقة
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Login;
