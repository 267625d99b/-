/**
 * خدمة PWA - إدارة Service Worker والتثبيت
 */

class PWAService {
  constructor() {
    this.deferredPrompt = null;
    this.isInstalled = false;
    this.registration = null;
    this.updateAvailable = false;
  }

  /**
   * تهيئة PWA
   */
  async init() {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker غير مدعوم');
      return false;
    }

    try {
      // تسجيل Service Worker
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered:', this.registration.scope);

      // التحقق من التحديثات
      this.registration.addEventListener('updatefound', () => {
        const newWorker = this.registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            this.updateAvailable = true;
            this.onUpdateAvailable?.();
          }
        });
      });

      // الاستماع لحدث التثبيت
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredPrompt = e;
        this.onInstallAvailable?.();
      });

      // التحقق من حالة التثبيت
      window.addEventListener('appinstalled', () => {
        this.isInstalled = true;
        this.deferredPrompt = null;
        this.onInstalled?.();
      });

      // التحقق إذا كان التطبيق مثبت
      this.isInstalled = window.matchMedia('(display-mode: standalone)').matches ||
                         window.navigator.standalone === true;

      return true;
    } catch (error) {
      console.error('فشل تسجيل Service Worker:', error);
      return false;
    }
  }

  /**
   * عرض نافذة التثبيت
   */
  async promptInstall() {
    if (!this.deferredPrompt) {
      console.warn('لا يمكن عرض نافذة التثبيت');
      return false;
    }

    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    
    this.deferredPrompt = null;
    return outcome === 'accepted';
  }

  /**
   * تحديث التطبيق
   */
  async update() {
    if (!this.registration) return false;

    try {
      await this.registration.update();
      
      if (this.registration.waiting) {
        this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        window.location.reload();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('فشل التحديث:', error);
      return false;
    }
  }

  /**
   * التحقق من إمكانية التثبيت
   */
  canInstall() {
    return !!this.deferredPrompt && !this.isInstalled;
  }

  /**
   * التحقق من وجود تحديث
   */
  hasUpdate() {
    return this.updateAvailable;
  }

  /**
   * مسح الكاش
   */
  async clearCache() {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
    console.log('تم مسح الكاش');
  }

  /**
   * الحصول على حجم الكاش
   */
  async getCacheSize() {
    if (!('storage' in navigator && 'estimate' in navigator.storage)) {
      return null;
    }

    const estimate = await navigator.storage.estimate();
    return {
      usage: estimate.usage,
      quota: estimate.quota,
      usageFormatted: this.formatBytes(estimate.usage),
      quotaFormatted: this.formatBytes(estimate.quota),
      percentage: ((estimate.usage / estimate.quota) * 100).toFixed(2)
    };
  }

  /**
   * تنسيق الحجم
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Callbacks
  onUpdateAvailable = null;
  onInstallAvailable = null;
  onInstalled = null;
}

export const pwaService = new PWAService();
export default pwaService;
