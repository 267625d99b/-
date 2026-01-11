import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const BrandingContext = createContext();

const defaultBranding = {
  company_name: 'نظام إدارة السائقين',
  company_name_en: 'Driver Management System',
  company_slogan: 'إدارة احترافية لأسطولك',
  logo: '',
  logo_dark: '',
  favicon: '',
  stamp: '',
  watermark: '',
  primary_color: '#2563eb',
  secondary_color: '#7c3aed',
  accent_color: '#10b981',
  print_header: '',
  print_footer: 'شكراً لتعاملكم معنا',
  show_watermark: true,
  show_stamp: true,
  watermark_opacity: 0.1,
  dark_mode: false,
  font_size: 'medium',
  sidebar_style: 'default',
  report_template: 'modern',
  receipt_template: 'default',
};

export const BrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState(defaultBranding);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBranding();
  }, []);

  useEffect(() => {
    applyBranding(branding);
  }, [branding]);

  const loadBranding = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // محاولة جلب من السيرفر أولاً (الأولوية للسيرفر دائماً)
      if (token) {
        try {
          const response = await api.get('/settings/branding');
          if (response.data && response.data.company_name) {
            const serverData = { ...defaultBranding, ...response.data };
            console.log('📥 تم جلب الهوية من السيرفر:', serverData.company_name);
            setBranding(serverData);
            localStorage.setItem('branding', JSON.stringify(serverData));
            applyBranding(serverData);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.log('⚠️ لم يتم الجلب من السيرفر:', e.message);
        }
      }

      // إذا فشل السيرفر، استخدم localStorage
      const saved = localStorage.getItem('branding');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.company_name) {
            console.log('📦 تم جلب الهوية من localStorage:', parsed.company_name);
            const localData = { ...defaultBranding, ...parsed };
            setBranding(localData);
            applyBranding(localData);
          }
        } catch (e) {
          console.log('خطأ في قراءة localStorage');
        }
      }
    } catch (error) {
      console.error('Error loading branding:', error);
    } finally {
      setLoading(false);
    }
  };

  // تطبيق الهوية البصرية فوراً على كل النظام
  const applyBranding = useCallback((settings) => {
    const root = document.documentElement;
    
    // تطبيق الألوان
    root.style.setProperty('--color-primary', settings.primary_color || '#2563eb');
    root.style.setProperty('--color-secondary', settings.secondary_color || '#7c3aed');
    root.style.setProperty('--color-accent', settings.accent_color || '#10b981');
    
    // تحويل اللون الرئيسي لـ RGB للاستخدام مع opacity
    const hexToRgb = (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#2563eb');
      return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '37, 99, 235';
    };
    
    root.style.setProperty('--color-primary-rgb', hexToRgb(settings.primary_color));
    root.style.setProperty('--color-secondary-rgb', hexToRgb(settings.secondary_color));
    root.style.setProperty('--color-accent-rgb', hexToRgb(settings.accent_color));
    
    // تطبيق حجم الخط
    const fontSizes = { small: '14px', medium: '16px', large: '18px' };
    root.style.setProperty('--base-font-size', fontSizes[settings.font_size] || '16px');
    document.body.style.fontSize = fontSizes[settings.font_size] || '16px';
    
    // تطبيق الوضع الليلي
    if (settings.dark_mode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }

    // تحديث favicon
    if (settings.favicon) {
      const link = document.querySelector("link[rel*='icon']") || document.createElement('link');
      link.type = 'image/x-icon';
      link.rel = 'shortcut icon';
      link.href = settings.favicon;
      document.getElementsByTagName('head')[0].appendChild(link);
    }

    // تحديث عنوان الصفحة
    if (settings.company_name) {
      document.title = settings.company_name;
    }

    console.log('✅ تم تطبيق الهوية البصرية:', settings.company_name);
  }, []);

  // تحديث الهوية البصرية وتطبيقها فوراً
  const updateBranding = useCallback(async (newSettings) => {
    const updated = { ...branding, ...newSettings };
    
    // تطبيق فوري على الواجهة
    setBranding(updated);
    applyBranding(updated);
    
    // حفظ محلياً
    localStorage.setItem('branding', JSON.stringify(updated));
    
    // حفظ في السيرفر
    try {
      await api.put('/settings/branding', updated);
      console.log('✅ تم حفظ الهوية البصرية في السيرفر');
    } catch (e) {
      console.log('💾 تم الحفظ محلياً فقط');
    }
  }, [branding, applyBranding]);

  return (
    <BrandingContext.Provider value={{ branding, updateBranding, loading, loadBranding }}>
      {children}
    </BrandingContext.Provider>
  );
};

export const useBranding = () => {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error('useBranding must be used within BrandingProvider');
  }
  return context;
};

export default BrandingContext;
