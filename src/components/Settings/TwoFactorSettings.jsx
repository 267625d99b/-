import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiShield, FiCheck, FiX, FiCopy, FiDownload, FiAlertTriangle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const TwoFactorSettings = () => {
  const [status, setStatus] = useState({ enabled: false, backupCodesRemaining: 0 });
  const [loading, setLoading] = useState(true);
  const [setupMode, setSetupMode] = useState(false);
  const [disableMode, setDisableMode] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [verifyCode, setVerifyCode] = useState(['', '', '', '', '', '']);
  const [backupCodes, setBackupCodes] = useState([]);
  const [disableForm, setDisableForm] = useState({ password: '', totpCode: '' });
  const codeRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await api.get('/auth/totp/status');
      setStatus(response.data);
    } catch (error) {
      console.error('Error fetching TOTP status:', error);
      // إذا كان الخطأ 401، نعتبر أن المصادقة غير مفعلة
      if (error.response?.status === 401) {
        setStatus({ enabled: false, backupCodesRemaining: 0 });
      }
    } finally {
      setLoading(false);
    }
  };

  const startSetup = async () => {
    try {
      setLoading(true);
      const response = await api.post('/auth/totp/setup');
      setSetupData(response.data);
      setSetupMode(true);
    } catch (error) {
      console.error('Setup error:', error);
      const errorMsg = error.response?.data?.message || 'فشل في بدء إعداد المصادقة الثنائية';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newCode = [...verifyCode];
    newCode[index] = value.slice(-1);
    setVerifyCode(newCode);
    if (value && index < 5) {
      codeRefs[index + 1].current?.focus();
    }
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !verifyCode[index] && index > 0) {
      codeRefs[index - 1].current?.focus();
    }
  };

  const verifySetup = async () => {
    const code = verifyCode.join('');
    if (code.length !== 6) {
      toast.error('الرجاء إدخال الرمز كاملاً');
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/auth/totp/verify-setup', { totpCode: code });
      setBackupCodes(response.data.backupCodes);
      toast.success('تم تفعيل المصادقة الثنائية بنجاح!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'رمز غير صحيح');
      setVerifyCode(['', '', '', '', '', '']);
      codeRefs[0].current?.focus();
    } finally {
      setLoading(false);
    }
  };

  const finishSetup = () => {
    setSetupMode(false);
    setSetupData(null);
    setVerifyCode(['', '', '', '', '', '']);
    setBackupCodes([]);
    fetchStatus();
  };

  const disableTOTP = async () => {
    if (!disableForm.password || !disableForm.totpCode) {
      toast.error('الرجاء إدخال جميع البيانات');
      return;
    }

    try {
      setLoading(true);
      await api.post('/auth/totp/disable', disableForm);
      toast.success('تم إلغاء المصادقة الثنائية');
      setDisableMode(false);
      setDisableForm({ password: '', totpCode: '' });
      fetchStatus();
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل في إلغاء المصادقة');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('تم النسخ!');
  };

  const downloadBackupCodes = () => {
    const content = `رموز الاسترداد - ذوق الخيال\n${'='.repeat(30)}\n\n${backupCodes.join('\n')}\n\n⚠️ احفظ هذه الرموز في مكان آمن\nكل رمز يمكن استخدامه مرة واحدة فقط`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !setupMode) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <FiShield className="text-2xl text-green-500" />
        <div>
          <h3 className="text-lg font-semibold dark:text-white">المصادقة الثنائية (2FA)</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            حماية إضافية باستخدام Google Authenticator
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!setupMode && !disableMode && (
          <motion.div
            key="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className={`p-4 rounded-lg border-2 ${
              status.enabled 
                ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' 
                : 'bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {status.enabled ? (
                    <FiCheck className="text-2xl text-green-500" />
                  ) : (
                    <FiX className="text-2xl text-gray-400" />
                  )}
                  <div>
                    <p className={`font-medium ${status.enabled ? 'text-green-700 dark:text-green-400' : 'text-gray-700 dark:text-gray-300'}`}>
                      {status.enabled ? 'المصادقة الثنائية مفعّلة' : 'المصادقة الثنائية غير مفعّلة'}
                    </p>
                    {status.enabled && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        رموز الاسترداد المتبقية: {status.backupCodesRemaining}
                      </p>
                    )}
                  </div>
                </div>
                
                {status.enabled ? (
                  <button
                    onClick={() => setDisableMode(true)}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    إلغاء التفعيل
                  </button>
                ) : (
                  <button
                    onClick={startSetup}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    تفعيل الآن
                  </button>
                )}
              </div>
            </div>

            {!status.enabled && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-medium text-blue-700 dark:text-blue-400 mb-2">لماذا المصادقة الثنائية؟</h4>
                <ul className="text-sm text-blue-600 dark:text-blue-300 space-y-1">
                  <li>• حماية حسابك حتى لو تم اختراق كلمة المرور</li>
                  <li>• رمز جديد كل 30 ثانية</li>
                  <li>• يعمل بدون إنترنت على هاتفك</li>
                </ul>
              </div>
            )}
          </motion.div>
        )}

        {setupMode && !backupCodes.length && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                امسح رمز QR باستخدام تطبيق Google Authenticator
              </p>
              {setupData?.qrCode && (
                <img src={setupData.qrCode} alt="QR Code" className="mx-auto rounded-lg shadow-lg" />
              )}
            </div>

            <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">أو أدخل الرمز يدوياً:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 p-2 bg-white dark:bg-gray-800 rounded font-mono text-sm break-all">
                  {setupData?.manualEntry}
                </code>
                <button
                  onClick={() => copyToClipboard(setupData?.manualEntry)}
                  className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                >
                  <FiCopy />
                </button>
              </div>
            </div>

            <div>
              <p className="text-center text-gray-600 dark:text-gray-300 mb-4">
                أدخل الرمز من التطبيق للتأكيد:
              </p>
              <div className="flex justify-center gap-2" dir="ltr">
                {verifyCode.map((digit, index) => (
                  <input
                    key={index}
                    ref={codeRefs[index]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(index, e.target.value)}
                    onKeyDown={(e) => handleCodeKeyDown(index, e)}
                    className="w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-green-500 focus:ring-2 focus:ring-green-500"
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { setSetupMode(false); setSetupData(null); setVerifyCode(['', '', '', '', '', '']); }}
                className="flex-1 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                إلغاء
              </button>
              <button
                onClick={verifySetup}
                disabled={loading || verifyCode.join('').length !== 6}
                className="flex-1 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
              >
                {loading ? 'جاري التحقق...' : 'تأكيد'}
              </button>
            </div>
          </motion.div>
        )}

        {backupCodes.length > 0 && (
          <motion.div
            key="backup"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="text-center">
              <FiCheck className="text-5xl text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-green-600 dark:text-green-400">تم التفعيل بنجاح!</h3>
            </div>

            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <div className="flex items-start gap-3">
                <FiAlertTriangle className="text-yellow-500 text-xl flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-700 dark:text-yellow-400">احفظ رموز الاسترداد</h4>
                  <p className="text-sm text-yellow-600 dark:text-yellow-300">
                    استخدم هذه الرموز للدخول إذا فقدت هاتفك. كل رمز يُستخدم مرة واحدة فقط.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
              {backupCodes.map((code, index) => (
                <code key={index} className="p-2 bg-white dark:bg-gray-800 rounded text-center font-mono">
                  {code}
                </code>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => copyToClipboard(backupCodes.join('\n'))}
                className="flex-1 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-center gap-2"
              >
                <FiCopy /> نسخ
              </button>
              <button
                onClick={downloadBackupCodes}
                className="flex-1 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-center gap-2"
              >
                <FiDownload /> تحميل
              </button>
            </div>

            <button
              onClick={finishSetup}
              className="w-full py-3 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              تم، لقد حفظت الرموز
            </button>
          </motion.div>
        )}

        {disableMode && (
          <motion.div
            key="disable"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-start gap-3">
                <FiAlertTriangle className="text-red-500 text-xl flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-red-700 dark:text-red-400">تحذير</h4>
                  <p className="text-sm text-red-600 dark:text-red-300">
                    إلغاء المصادقة الثنائية سيجعل حسابك أقل أماناً
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 dark:text-gray-300">كلمة المرور</label>
                <input
                  type="password"
                  value={disableForm.password}
                  onChange={(e) => setDisableForm({ ...disableForm, password: e.target.value })}
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="أدخل كلمة المرور"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 dark:text-gray-300">رمز المصادقة</label>
                <input
                  type="text"
                  value={disableForm.totpCode}
                  onChange={(e) => setDisableForm({ ...disableForm, totpCode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white text-center font-mono text-xl tracking-widest"
                  placeholder="000000"
                  maxLength={6}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { setDisableMode(false); setDisableForm({ password: '', totpCode: '' }); }}
                className="flex-1 py-3 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                إلغاء
              </button>
              <button
                onClick={disableTOTP}
                disabled={loading || !disableForm.password || disableForm.totpCode.length !== 6}
                className="flex-1 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
              >
                {loading ? 'جاري الإلغاء...' : 'إلغاء التفعيل'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TwoFactorSettings;
