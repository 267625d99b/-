/**
 * Session Timeout Warning - تحذير انتهاء الجلسة
 */
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiClock, FiLogOut, FiRefreshCw } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { 
  startActivityMonitoring, 
  getSessionRemainingMinutes,
  isSessionValid 
} from '../../utils/security';

const SessionTimeout = ({ 
  warningMinutes = 5,      // إظهار التحذير قبل 5 دقائق
  inactivityMinutes = 30,  // تسجيل الخروج بعد 30 دقيقة من عدم النشاط
  onLogout 
}) => {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('auth');
    toast.warning('تم تسجيل الخروج بسبب انتهاء الجلسة');
    if (onLogout) onLogout();
    navigate('/login');
  }, [navigate, onLogout]);

  const refreshSession = async () => {
    setIsRefreshing(true);
    try {
      const response = await api.post('/auth/refresh');
      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        const auth = localStorage.getItem('auth');
        if (auth) {
          const parsedAuth = JSON.parse(auth);
          parsedAuth.token = response.data.token;
          localStorage.setItem('auth', JSON.stringify(parsedAuth));
        }
        setShowWarning(false);
        toast.success('تم تجديد الجلسة بنجاح');
      }
    } catch (error) {
      console.error('فشل تجديد الجلسة:', error);
      toast.error('فشل تجديد الجلسة');
      handleLogout();
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // مراقبة النشاط
    const stopMonitoring = startActivityMonitoring(() => {
      // عدم النشاط لفترة طويلة
      handleLogout();
    }, inactivityMinutes);

    // فحص دوري لوقت الجلسة
    const checkSession = setInterval(() => {
      if (!isSessionValid()) {
        handleLogout();
        return;
      }

      const remaining = getSessionRemainingMinutes();
      setRemainingTime(remaining);

      if (remaining <= warningMinutes && remaining > 0) {
        setShowWarning(true);
      } else if (remaining <= 0) {
        handleLogout();
      } else {
        setShowWarning(false);
      }
    }, 30000); // فحص كل 30 ثانية

    return () => {
      stopMonitoring();
      clearInterval(checkSession);
    };
  }, [handleLogout, inactivityMinutes, warningMinutes]);

  return (
    <AnimatePresence>
      {showWarning && (
        <motion.div
          initial={{ opacity: 0, y: -100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -100 }}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
        >
          <div className="bg-yellow-500 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4">
            <FiClock className="text-2xl animate-pulse" />
            <div>
              <p className="font-semibold">جلستك على وشك الانتهاء</p>
              <p className="text-sm opacity-90">
                متبقي {remainingTime} دقيقة
              </p>
            </div>
            <div className="flex gap-2 mr-4">
              <button
                onClick={refreshSession}
                disabled={isRefreshing}
                className="px-4 py-2 bg-white text-yellow-600 rounded-lg hover:bg-yellow-50 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <FiRefreshCw className={isRefreshing ? 'animate-spin' : ''} />
                تجديد
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors flex items-center gap-2"
              >
                <FiLogOut />
                خروج
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SessionTimeout;
