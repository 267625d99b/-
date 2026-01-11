/**
 * Security Settings - إعدادات الأمان
 */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiShield, FiLock, FiKey, FiActivity, FiAlertTriangle, 
  FiCheck, FiX, FiRefreshCw, FiLogOut, FiMonitor, FiSmartphone
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import TwoFactorSettings from './TwoFactorSettings';
import { useTheme } from '../../contexts/ThemeContext';
import { getSessionRemainingMinutes, getBrowserFingerprint } from '../../utils/security';

const SecuritySettings = () => {
  const { currentTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('2fa');
  const [sessions, setSessions] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [loading, setLoading] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const tabs = [
    { id: '2fa', label: 'المصادقة الثنائية', icon: FiShield },
    { id: 'password', label: 'كلمة المرور', icon: FiLock },
    { id: 'sessions', label: 'الجلسات النشطة', icon: FiMonitor },
    { id: 'activity', label: 'سجل النشاط', icon: FiActivity }
  ];

  useEffect(() => {
    if (activeTab === 'sessions') {
      fetchSessions();
    } else if (activeTab === 'activity') {
      fetchActivityLog();
    }
  }, [activeTab]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      // محاكاة جلب الجلسات النشطة
      const currentFingerprint = getBrowserFingerprint();
      setSessions([
        {
          id: 1,
          device: 'هذا الجهاز',
          browser: navigator.userAgent.includes('Chrome') ? 'Chrome' : 
                   navigator.userAgent.includes('Firefox') ? 'Firefox' : 'متصفح آخر',
          ip: '192.168.1.x',
          location: 'الرياض، السعودية',
          lastActive: new Date().toISOString(),
          isCurrent: true,
          fingerprint: currentFingerprint
        }
      ]);
    } catch (error) {
      console.error('خطأ في جلب الجلسات:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityLog = async () => {
    setLoading(true);
    try {
      // محاكاة جلب سجل النشاط
      setActivityLog([
        { id: 1, action: 'تسجيل دخول', ip: '192.168.1.x', timestamp: new Date().toISOString(), status: 'success' },
        { id: 2, action: 'تحديث الملف الشخصي', ip: '192.168.1.x', timestamp: new Date(Date.now() - 3600000).toISOString(), status: 'success' },
        { id: 3, action: 'تغيير كلمة المرور', ip: '192.168.1.x', timestamp: new Date(Date.now() - 86400000).toISOString(), status: 'success' }
      ]);
    } catch (error) {
      console.error('خطأ في جلب سجل النشاط:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('كلمة المرور الجديدة غير متطابقة');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    setLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      toast.success('تم تغيير كلمة المرور بنجاح');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل في تغيير كلمة المرور');
    } finally {
      setLoading(false);
    }
  };

  const terminateSession = async (sessionId) => {
    try {
      // await api.delete(`/auth/sessions/${sessionId}`);
      setSessions(sessions.filter(s => s.id !== sessionId));
      toast.success('تم إنهاء الجلسة');
    } catch (error) {
      toast.error('فشل في إنهاء الجلسة');
    }
  };

  const terminateAllSessions = async () => {
    try {
      // await api.delete('/auth/sessions/all');
      toast.success('تم إنهاء جميع الجلسات الأخرى');
      fetchSessions();
    } catch (error) {
      toast.error('فشل في إنهاء الجلسات');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const remainingMinutes = getSessionRemainingMinutes();

  return (
    <div className="space-y-6">
      {/* معلومات الجلسة الحالية */}
      <div className={`p-4 rounded-xl ${
        currentTheme === 'dark' ? 'bg-blue-900/20 border border-blue-800' : 'bg-blue-50 border border-blue-200'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiShield className="text-blue-500 text-xl" />
            <div>
              <p className={`font-medium ${currentTheme === 'dark' ? 'text-blue-400' : 'text-blue-700'}`}>
                جلستك الحالية
              </p>
              <p className={`text-sm ${currentTheme === 'dark' ? 'text-blue-300' : 'text-blue-600'}`}>
                متبقي {remainingMinutes} دقيقة قبل انتهاء الجلسة
              </p>
            </div>
          </div>
          <button
            onClick={() => api.post('/auth/refresh').then(() => toast.success('تم تجديد الجلسة'))}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <FiRefreshCw />
            تجديد
          </button>
        </div>
      </div>

      {/* التبويبات */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto pb-1">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-primary-500 text-white'
                : currentTheme === 'dark'
                  ? 'text-gray-400 hover:text-white hover:bg-gray-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <tab.icon />
            {tab.label}
          </button>
        ))}
      </div>

      {/* محتوى التبويبات */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {activeTab === '2fa' && <TwoFactorSettings />}

        {activeTab === 'password' && (
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
            <div>
              <label className={`block text-sm font-medium mb-2 ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                كلمة المرور الحالية
              </label>
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                className={`w-full p-3 rounded-lg border ${
                  currentTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300'
                }`}
                required
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                كلمة المرور الجديدة
              </label>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                className={`w-full p-3 rounded-lg border ${
                  currentTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300'
                }`}
                required
                minLength={8}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-2 ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                تأكيد كلمة المرور الجديدة
              </label>
              <input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                className={`w-full p-3 rounded-lg border ${
                  currentTheme === 'dark' 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300'
                }`}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 transition-colors"
            >
              {loading ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
            </button>
          </form>
        )}

        {activeTab === 'sessions' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className={`font-semibold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                الجلسات النشطة
              </h3>
              <button
                onClick={terminateAllSessions}
                className="text-red-500 hover:text-red-600 text-sm flex items-center gap-1"
              >
                <FiLogOut />
                إنهاء جميع الجلسات الأخرى
              </button>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map(session => (
                  <div
                    key={session.id}
                    className={`p-4 rounded-xl border ${
                      session.isCurrent
                        ? currentTheme === 'dark' 
                          ? 'bg-green-900/20 border-green-800' 
                          : 'bg-green-50 border-green-200'
                        : currentTheme === 'dark'
                          ? 'bg-gray-800 border-gray-700'
                          : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {session.device.includes('موبايل') ? (
                          <FiSmartphone className="text-2xl text-gray-400" />
                        ) : (
                          <FiMonitor className="text-2xl text-gray-400" />
                        )}
                        <div>
                          <p className={`font-medium ${currentTheme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                            {session.device}
                            {session.isCurrent && (
                              <span className="mr-2 text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">
                                الجلسة الحالية
                              </span>
                            )}
                          </p>
                          <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                            {session.browser} • {session.location}
                          </p>
                          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                            آخر نشاط: {formatDate(session.lastActive)}
                          </p>
                        </div>
                      </div>
                      {!session.isCurrent && (
                        <button
                          onClick={() => terminateSession(session.id)}
                          className="text-red-500 hover:text-red-600 p-2"
                        >
                          <FiX />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-4">
            <h3 className={`font-semibold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
              سجل النشاط الأخير
            </h3>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-2">
                {activityLog.map(log => (
                  <div
                    key={log.id}
                    className={`p-3 rounded-lg flex items-center justify-between ${
                      currentTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {log.status === 'success' ? (
                        <FiCheck className="text-green-500" />
                      ) : (
                        <FiAlertTriangle className="text-red-500" />
                      )}
                      <div>
                        <p className={`font-medium ${currentTheme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                          {log.action}
                        </p>
                        <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          IP: {log.ip}
                        </p>
                      </div>
                    </div>
                    <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {formatDate(log.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default SecuritySettings;
