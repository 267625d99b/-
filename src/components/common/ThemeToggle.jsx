import { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSun, FiMoon, FiDroplet, FiCheck, FiX } from 'react-icons/fi';
import ThemeContext, { presetThemes } from '../../contexts/ThemeContext';

const ThemeToggle = () => {
  const [isOpen, setIsOpen] = useState(false);
  
  // استخدام useContext مباشرة للتحقق من وجود الـ context
  const themeContext = useContext(ThemeContext);
  
  // التأكد من وجود الـ context والثيم
  if (!themeContext) {
    return null;
  }
  
  const { currentTheme, changeTheme } = themeContext;
  
  if (!currentTheme || !currentTheme.colors) {
    return null;
  }

  const quickThemes = [
    { id: 'default', icon: '☀️', label: 'فاتح' },
    { id: 'dark', icon: '🌙', label: 'داكن' },
    { id: 'ocean', icon: '🌊', label: 'محيط' },
    { id: 'forest', icon: '🌲', label: 'غابة' },
    { id: 'sunset', icon: '🌅', label: 'غروب' },
    { id: 'purple', icon: '💜', label: 'بنفسجي' },
    { id: 'midnight', icon: '🌌', label: 'منتصف الليل' },
    { id: 'rose', icon: '🌹', label: 'وردي' },
  ];

  return (
    <div className="fixed bottom-6 left-6 z-50">
      {/* زر التبديل الرئيسي */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all"
        style={{ 
          backgroundColor: currentTheme.colors.primary,
          color: 'white'
        }}
      >
        {isOpen ? (
          <FiX className="w-6 h-6" />
        ) : (
          <FiDroplet className="w-6 h-6" />
        )}
      </motion.button>

      {/* قائمة الثيمات */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            className="absolute bottom-16 left-0 p-3 rounded-xl shadow-2xl min-w-[200px]"
            style={{ 
              backgroundColor: currentTheme.colors.cardBg,
              border: `1px solid ${currentTheme.colors.borderLight}`
            }}
          >
            <h4 
              className="text-sm font-bold mb-3 pb-2 border-b"
              style={{ 
                color: currentTheme.colors.textPrimary,
                borderColor: currentTheme.colors.borderLight
              }}
            >
              اختر الثيم
            </h4>
            
            <div className="grid grid-cols-2 gap-2">
              {quickThemes.map(theme => (
                <motion.button
                  key={theme.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    changeTheme(theme.id);
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                  style={{ 
                    backgroundColor: currentTheme.id === theme.id 
                      ? currentTheme.colors.primary 
                      : currentTheme.colors.bgTertiary,
                    color: currentTheme.id === theme.id 
                      ? 'white' 
                      : currentTheme.colors.textSecondary
                  }}
                >
                  <span>{theme.icon}</span>
                  <span>{theme.label}</span>
                  {currentTheme.id === theme.id && (
                    <FiCheck className="w-4 h-4 mr-auto" />
                  )}
                </motion.button>
              ))}
            </div>

            {/* رابط للإعدادات */}
            <a
              href="/settings"
              onClick={() => setIsOpen(false)}
              className="block mt-3 pt-2 text-center text-xs border-t"
              style={{ 
                color: currentTheme.colors.primary,
                borderColor: currentTheme.colors.borderLight
              }}
            >
              المزيد من الخيارات ←
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ThemeToggle;
