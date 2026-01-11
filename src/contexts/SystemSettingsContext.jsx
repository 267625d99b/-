import { createContext, useContext, useState, useEffect } from 'react';

const SystemSettingsContext = createContext();

export const useSystemSettings = () => {
  const context = useContext(SystemSettingsContext);
  if (!context) {
    throw new Error('useSystemSettings must be used within SystemSettingsProvider');
  }
  return context;
};

export const SystemSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    font_size: 'medium',
    density: 'normal',
    number_format: 'arabic',
    date_format: 'hijri',
    time_format: '12',
    timezone: 'Asia/Riyadh',
    language: 'ar',
    direction: 'rtl',
    animations: true,
    cache_enabled: true,
    lazy_loading: true,
    items_per_page: 25
  });

  // تحميل الإعدادات من localStorage
  useEffect(() => {
    const saved = localStorage.getItem('systemSettings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSettings(prev => ({ ...prev, ...parsed.display, ...parsed.performance }));
      } catch (e) {
        console.log('Error loading settings');
      }
    }
  }, []);

  // تطبيق الإعدادات على الـ DOM
  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  const applySettings = (s) => {
    const root = document.documentElement;
    
    // 1. حجم الخط
    const fontSizes = { small: '14px', medium: '16px', large: '18px' };
    root.style.setProperty('--app-font-size', fontSizes[s.font_size] || '16px');
    document.body.style.fontSize = fontSizes[s.font_size] || '16px';
    
    // 2. كثافة العرض (padding/spacing)
    const densityValues = {
      compact: { padding: '0.5rem', gap: '0.5rem', cardPadding: '1rem' },
      normal: { padding: '1rem', gap: '1rem', cardPadding: '1.5rem' },
      comfortable: { padding: '1.5rem', gap: '1.5rem', cardPadding: '2rem' }
    };
    const density = densityValues[s.density] || densityValues.normal;
    root.style.setProperty('--app-padding', density.padding);
    root.style.setProperty('--app-gap', density.gap);
    root.style.setProperty('--card-padding', density.cardPadding);
    
    // 3. اتجاه الواجهة
    root.dir = s.direction || 'rtl';
    root.lang = s.language || 'ar';
    
    // 4. الرسوم المتحركة
    if (!s.animations) {
      root.style.setProperty('--animation-duration', '0s');
      root.classList.add('no-animations');
    } else {
      root.style.setProperty('--animation-duration', '0.3s');
      root.classList.remove('no-animations');
    }
  };

  // تنسيق الأرقام
  const formatNumber = (num) => {
    if (settings.number_format === 'arabic') {
      return num.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    }
    return num.toString();
  };

  // تنسيق التاريخ
  const formatDate = (date) => {
    if (!date) return '-';
    const d = new Date(date);
    
    if (settings.date_format === 'hijri') {
      return d.toLocaleDateString('ar-SA-u-ca-islamic');
    } else if (settings.date_format === 'gregorian') {
      return d.toLocaleDateString('en-US');
    } else {
      return d.toLocaleDateString('ar-SA');
    }
  };

  // تنسيق الوقت
  const formatTime = (date) => {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: settings.time_format === '12'
    });
  };

  // تحديث الإعدادات
  const updateSettings = (newSettings) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      // حفظ في localStorage
      localStorage.setItem('systemSettings', JSON.stringify({
        display: updated,
        performance: updated
      }));
      return updated;
    });
  };

  return (
    <SystemSettingsContext.Provider value={{
      settings,
      updateSettings,
      formatNumber,
      formatDate,
      formatTime
    }}>
      {children}
    </SystemSettingsContext.Provider>
  );
};

export default SystemSettingsContext;
