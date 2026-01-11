// خدمة إشعارات المتصفح (Push Notifications)
import api from './api';

class PushNotificationService {
  constructor() {
    this.permission = 'default';
    this.supported = 'Notification' in window;
  }

  // التحقق من دعم المتصفح
  isSupported() {
    return this.supported;
  }

  // طلب إذن الإشعارات
  async requestPermission() {
    if (!this.supported) {
      console.warn('المتصفح لا يدعم الإشعارات');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.permission = permission;
      return permission === 'granted';
    } catch (error) {
      console.error('خطأ في طلب إذن الإشعارات:', error);
      return false;
    }
  }

  // التحقق من حالة الإذن
  getPermission() {
    if (!this.supported) return 'unsupported';
    return Notification.permission;
  }

  // إرسال إشعار محلي
  async showNotification(title, options = {}) {
    if (!this.supported || Notification.permission !== 'granted') {
      console.warn('لا يمكن إرسال الإشعار - الإذن غير ممنوح');
      return null;
    }

    const defaultOptions = {
      icon: '/logo.png',
      badge: '/badge.png',
      dir: 'rtl',
      lang: 'ar',
      vibrate: [200, 100, 200],
      requireInteraction: false,
      silent: false,
      ...options
    };

    try {
      const notification = new Notification(title, defaultOptions);
      
      notification.onclick = () => {
        window.focus();
        if (options.link) {
          window.location.href = options.link;
        }
        notification.close();
      };

      return notification;
    } catch (error) {
      console.error('خطأ في إرسال الإشعار:', error);
      return null;
    }
  }

  // إرسال إشعار حسب النوع
  async showTypedNotification(type, title, message, link = null) {
    const typeConfig = {
      error: { icon: '🚨', tag: 'error' },
      warning: { icon: '⚠️', tag: 'warning' },
      info: { icon: 'ℹ️', tag: 'info' },
      success: { icon: '✅', tag: 'success' }
    };

    const config = typeConfig[type] || typeConfig.info;

    return this.showNotification(`${config.icon} ${title}`, {
      body: message,
      tag: config.tag,
      link,
      renotify: true
    });
  }

  // الاشتراك في الإشعارات على السيرفر
  async subscribe() {
    try {
      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        throw new Error('لم يتم منح إذن الإشعارات');
      }

      // إرسال الاشتراك للسيرفر
      const subscription = {
        endpoint: 'browser-notification',
        keys: { browser: navigator.userAgent }
      };

      await api.post('/notifications/push/subscribe', { subscription });
      
      localStorage.setItem('pushNotificationsEnabled', 'true');
      return true;
    } catch (error) {
      console.error('خطأ في الاشتراك:', error);
      return false;
    }
  }

  // إلغاء الاشتراك
  async unsubscribe() {
    try {
      await api.post('/notifications/push/unsubscribe');
      localStorage.removeItem('pushNotificationsEnabled');
      return true;
    } catch (error) {
      console.error('خطأ في إلغاء الاشتراك:', error);
      return false;
    }
  }

  // التحقق من حالة الاشتراك
  isSubscribed() {
    return localStorage.getItem('pushNotificationsEnabled') === 'true';
  }

  // فحص الإشعارات الجديدة وعرضها
  async checkAndShowNotifications() {
    if (!this.isSubscribed() || Notification.permission !== 'granted') {
      return;
    }

    try {
      const response = await api.get('/notifications?is_read=false&limit=5');
      const notifications = response.data;

      // عرض آخر إشعار غير مقروء
      if (notifications.length > 0) {
        const latest = notifications[0];
        const lastShown = localStorage.getItem('lastNotificationId');
        
        if (lastShown !== String(latest.id)) {
          await this.showTypedNotification(
            latest.type,
            latest.title,
            latest.message,
            latest.link
          );
          localStorage.setItem('lastNotificationId', String(latest.id));
        }
      }
    } catch (error) {
      console.error('خطأ في فحص الإشعارات:', error);
    }
  }

  // بدء الفحص الدوري
  startPolling(interval = 60000) {
    // فحص فوري
    this.checkAndShowNotifications();
    
    // فحص دوري
    this.pollingInterval = setInterval(() => {
      this.checkAndShowNotifications();
    }, interval);
  }

  // إيقاف الفحص الدوري
  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }
}

// إنشاء instance واحد
const pushNotifications = new PushNotificationService();

export default pushNotifications;
