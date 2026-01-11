import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiBell, FiMail, FiSmartphone, FiMonitor, FiSave, FiRefreshCw,
  FiCheck, FiX, FiAlertCircle, FiSend, FiSettings
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const NotificationSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(null);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  
  const [settings, setSettings] = useState({
    email_enabled: true,
    sms_enabled: true,
    push_enabled: true,
    payment_reminders: true,
    overdue_alerts: true,
    insurance_alerts: true,
    license_alerts: true,
    maintenance_alerts: true,
    daily_report: false
  });

  const [testRecipient, setTestRecipient] = useState({
    email: '',
    phone: ''
  });

  useEffect(() => {
    fetchSettings();
    checkPushSupport();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/notifications/settings');
      if (response.data) {
        setSettings(prev => ({ ...prev, ...response.data }));
      }
    } catch (error) {
      console.log('Using default settings');
    } finally {
      setLoading(false);
    }
  };

  const checkPushSupport = () => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setPushSupported(true);
      // التحقق من الاشتراك الحالي
      navigator.serviceWorker.ready.then(registration => {
        registration.pushManager.getSubscription().then(subscription => {
          setPushSubscribed(!!subscription);
        });
      });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/notifications/settings', { settings });
      toast.success('تم حفظ إعدادات الإشعارات');
    } catch (error) {
      toast.error('حدث خطأ في حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = async (channel) => {
    setTesting(channel);
    try {
      const recipient = channel === 'email' ? testRecipient.email : 
                       channel === 'sms' ? testRecipient.phone : null;
      
      if ((channel === 'email' || channel === 'sms') && !recipient) {
        toast.error(`الرجاء إدخال ${channel === 'email' ? 'البريد الإلكتروني' : 'رقم الهاتف'}`);
        return;
      }

      const response = await api.post('/notifications/test', { channel, recipient });
      
      if (response.data.result?.success) {
        toast.success(`تم إرسال إشعار ${channel} التجريبي بنجاح`);
      } else if (response.data.result?.logged) {
        toast.info('تم تسجيل الإشعار (الإعدادات غير مكتملة)');
      } else {
        toast.warning(response.data.result?.message || 'لم يتم إرسال الإشعار');
      }
    } catch (error) {
      toast.error('حدث خطأ في إرسال الإشعار التجريبي');
    } finally {
      setTesting(null);
    }
  };

  const subscribeToPush = async () => {
    try {
      // الحصول على المفتاح العام
      const keyResponse = await api.get('/notifications/push/public-key');
      const publicKey = keyResponse.data.publicKey;
      
      if (!publicKey) {
        toast.error('VAPID Key غير مُعد في السيرفر');
        return;
      }

      // تسجيل Service Worker
      const registration = await navigator.serviceWorker.ready;
      
      // الاشتراك في Push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });

      // إرسال الاشتراك للسيرفر
      await api.post('/notifications/push/subscribe', { subscription });
      
      setPushSubscribed(true);
      toast.success('تم تفعيل إشعارات المتصفح');
    } catch (error) {
      console.error('خطأ في الاشتراك:', error);
      if (error.name === 'NotAllowedError') {
        toast.error('تم رفض إذن الإشعارات. يرجى السماح من إعدادات المتصفح');
      } else {
        toast.error('حدث خطأ في تفعيل الإشعارات');
      }
    }
  };

  const unsubscribeFromPush = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();
      }
      
      await api.post('/notifications/push/unsubscribe');
      setPushSubscribed(false);
      toast.success('تم إلغاء إشعارات المتصفح');
    } catch (error) {
      toast.error('حدث خطأ في إلغاء الإشعارات');
    }
  };

  // تحويل Base64 إلى Uint8Array
  const urlBase64ToUint8Array = (base64String) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <FiBell className="w-6 h-6 text-primary-600" />
        <h2 className="text-xl font-bold text-gray-800">إعدادات الإشعارات</h2>
      </div>

      {/* قنوات الإشعارات */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Email */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border-2 transition-all ${
            settings.email_enabled ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FiMail className={`w-5 h-5 ${settings.email_enabled ? 'text-green-600' : 'text-gray-400'}`} />
              <span className="font-medium">البريد الإلكتروني</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.email_enabled}
                onChange={(e) => setSettings({ ...settings, email_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
            </label>
          </div>
          <p className="text-sm text-gray-600 mb-3">إرسال الإشعارات عبر البريد الإلكتروني</p>
          <div className="space-y-2">
            <input
              type="email"
              placeholder="بريد للاختبار"
              value={testRecipient.email}
              onChange={(e) => setTestRecipient({ ...testRecipient, email: e.target.value })}
              className="input-field text-sm"
            />
            <button
              onClick={() => handleTestNotification('email')}
              disabled={testing === 'email'}
              className="w-full btn-secondary text-sm flex items-center justify-center gap-2"
            >
              {testing === 'email' ? <FiRefreshCw className="animate-spin" /> : <FiSend />}
              اختبار
            </button>
          </div>
        </motion.div>

        {/* SMS */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`p-4 rounded-xl border-2 transition-all ${
            settings.sms_enabled ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FiSmartphone className={`w-5 h-5 ${settings.sms_enabled ? 'text-blue-600' : 'text-gray-400'}`} />
              <span className="font-medium">الرسائل النصية</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.sms_enabled}
                onChange={(e) => setSettings({ ...settings, sms_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          <p className="text-sm text-gray-600 mb-3">إرسال SMS للسائقين</p>
          <div className="space-y-2">
            <input
              type="tel"
              placeholder="رقم للاختبار (05xxxxxxxx)"
              value={testRecipient.phone}
              onChange={(e) => setTestRecipient({ ...testRecipient, phone: e.target.value })}
              className="input-field text-sm"
              dir="ltr"
            />
            <button
              onClick={() => handleTestNotification('sms')}
              disabled={testing === 'sms'}
              className="w-full btn-secondary text-sm flex items-center justify-center gap-2"
            >
              {testing === 'sms' ? <FiRefreshCw className="animate-spin" /> : <FiSend />}
              اختبار
            </button>
          </div>
        </motion.div>

        {/* Push */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`p-4 rounded-xl border-2 transition-all ${
            settings.push_enabled && pushSubscribed ? 'border-purple-500 bg-purple-50' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FiMonitor className={`w-5 h-5 ${settings.push_enabled ? 'text-purple-600' : 'text-gray-400'}`} />
              <span className="font-medium">إشعارات المتصفح</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.push_enabled}
                onChange={(e) => setSettings({ ...settings, push_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>
          <p className="text-sm text-gray-600 mb-3">إشعارات فورية في المتصفح</p>
          
          {!pushSupported ? (
            <div className="text-sm text-orange-600 flex items-center gap-2">
              <FiAlertCircle />
              المتصفح لا يدعم الإشعارات
            </div>
          ) : pushSubscribed ? (
            <div className="space-y-2">
              <div className="text-sm text-green-600 flex items-center gap-2">
                <FiCheck />
                الإشعارات مفعلة
              </div>
              <button
                onClick={unsubscribeFromPush}
                className="w-full btn-danger text-sm flex items-center justify-center gap-2"
              >
                <FiX /> إلغاء التفعيل
              </button>
              <button
                onClick={() => handleTestNotification('push')}
                disabled={testing === 'push'}
                className="w-full btn-secondary text-sm flex items-center justify-center gap-2"
              >
                {testing === 'push' ? <FiRefreshCw className="animate-spin" /> : <FiSend />}
                اختبار
              </button>
            </div>
          ) : (
            <button
              onClick={subscribeToPush}
              className="w-full btn-primary text-sm flex items-center justify-center gap-2"
            >
              <FiBell /> تفعيل الإشعارات
            </button>
          )}
        </motion.div>
      </div>

      {/* أنواع الإشعارات */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-xl border p-6"
      >
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiSettings className="text-primary-600" />
          أنواع الإشعارات
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { key: 'payment_reminders', label: 'تذكيرات المدفوعات', desc: 'تذكير قبل موعد الاستحقاق' },
            { key: 'overdue_alerts', label: 'تنبيهات التأخير', desc: 'تنبيه عند تأخر الدفع' },
            { key: 'insurance_alerts', label: 'تنبيهات التأمين', desc: 'تنبيه قبل انتهاء التأمين' },
            { key: 'license_alerts', label: 'تنبيهات الرخص', desc: 'تنبيه قبل انتهاء الرخصة' },
            { key: 'maintenance_alerts', label: 'تنبيهات الصيانة', desc: 'تذكير بمواعيد الصيانة' },
            { key: 'daily_report', label: 'التقرير اليومي', desc: 'إرسال تقرير يومي بالبريد' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
            >
              <div>
                <span className="font-medium text-gray-800">{item.label}</span>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
              />
            </label>
          ))}
        </div>
      </motion.div>

      {/* زر الحفظ */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex items-center gap-2 px-6"
        >
          {saving ? <FiRefreshCw className="animate-spin" /> : <FiSave />}
          حفظ الإعدادات
        </button>
      </div>
    </div>
  );
};

export default NotificationSettings;
