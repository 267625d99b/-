import { useState, useEffect, memo } from 'react';
import { FiDownload, FiX, FiSmartphone, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import { pwaService } from '../../services/pwaService';

/**
 * مكون لعرض نافذة تثبيت PWA
 */
const PWAInstallPrompt = memo(() => {
  const [showPrompt, setShowPrompt] = useState(false);
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // تهيئة PWA
    pwaService.init();

    // عند توفر التثبيت
    pwaService.onInstallAvailable = () => {
      // عرض النافذة بعد 30 ثانية
      setTimeout(() => {
        if (pwaService.canInstall()) {
          setShowPrompt(true);
        }
      }, 30000);
    };

    // عند توفر تحديث
    pwaService.onUpdateAvailable = () => {
      setShowUpdatePrompt(true);
    };

    // عند اكتمال التثبيت
    pwaService.onInstalled = () => {
      setInstalled(true);
      setTimeout(() => setShowPrompt(false), 3000);
    };

    return () => {
      pwaService.onInstallAvailable = null;
      pwaService.onUpdateAvailable = null;
      pwaService.onInstalled = null;
    };
  }, []);

  const handleInstall = async () => {
    setInstalling(true);
    const success = await pwaService.promptInstall();
    setInstalling(false);
    
    if (!success) {
      setShowPrompt(false);
    }
  };

  const handleUpdate = async () => {
    await pwaService.update();
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // لا تعرض مرة أخرى لمدة أسبوع
    localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
  };

  // التحقق من الإخفاء السابق
  useEffect(() => {
    const dismissed = localStorage.getItem('pwa-prompt-dismissed');
    if (dismissed) {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      if (parseInt(dismissed) > weekAgo) {
        setShowPrompt(false);
      }
    }
  }, []);

  return (
    <>
      {/* نافذة التثبيت */}
      <AnimatePresence>
        {showPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50"
          >
            <div className="bg-white rounded-2xl shadow-2xl border overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <FiSmartphone className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">تثبيت التطبيق</h3>
                      <p className="text-sm opacity-90">للوصول السريع</p>
                    </div>
                  </div>
                  <button
                    onClick={handleDismiss}
                    className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <FiX className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                {installed ? (
                  <div className="flex items-center gap-3 text-green-600">
                    <FiCheck className="w-6 h-6" />
                    <span className="font-medium">تم تثبيت التطبيق بنجاح!</span>
                  </div>
                ) : (
                  <>
                    <p className="text-gray-600 text-sm mb-4">
                      ثبّت التطبيق على جهازك للوصول السريع والعمل بدون إنترنت
                    </p>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={handleInstall}
                        disabled={installing}
                        className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {installing ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            جاري التثبيت...
                          </>
                        ) : (
                          <>
                            <FiDownload className="w-5 h-5" />
                            تثبيت الآن
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleDismiss}
                        className="px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                      >
                        لاحقاً
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* نافذة التحديث */}
      <AnimatePresence>
        {showUpdatePrompt && (
          <motion.div
            initial={{ opacity: 0, y: -100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -100 }}
            className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50"
          >
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl shadow-2xl p-4 text-white">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <FiRefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold">تحديث متاح</h3>
                  <p className="text-sm opacity-90">نسخة جديدة من التطبيق</p>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={handleUpdate}
                  className="flex-1 bg-white text-green-600 py-2 px-4 rounded-lg font-medium hover:bg-green-50 transition-colors"
                >
                  تحديث الآن
                </button>
                <button
                  onClick={() => setShowUpdatePrompt(false)}
                  className="px-4 py-2 text-white/80 hover:text-white transition-colors"
                >
                  لاحقاً
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});

PWAInstallPrompt.displayName = 'PWAInstallPrompt';

export default PWAInstallPrompt;
