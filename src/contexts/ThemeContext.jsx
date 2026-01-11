import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const ThemeContext = createContext();

// الثيمات الجاهزة - ألوان رجالية فقط
export const presetThemes = {
  default: {
    id: 'default',
    name: 'الافتراضي',
    nameEn: 'Default',
    mode: 'light',
    colors: {
      primary: '#059669',
      secondary: '#10b981',
      accent: '#0d9488',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#ffffff',
      bgSecondary: '#f8fafc',
      bgTertiary: '#f1f5f9',
      textPrimary: '#1f2937',
      textSecondary: '#4b5563',
      textMuted: '#9ca3af',
      borderLight: '#e5e7eb',
      borderMedium: '#d1d5db',
      sidebarBg: '#1e293b',
      sidebarText: '#e2e8f0',
      sidebarHover: '#334155',
      sidebarActive: '#059669',
      headerBg: '#ffffff',
      headerText: '#1f2937',
      cardBg: '#ffffff',
      cardBorder: '#e5e7eb',
      cardShadow: 'rgba(0, 0, 0, 0.1)',
    }
  },
  dark: {
    id: 'dark',
    name: 'الداكن',
    nameEn: 'Dark',
    mode: 'dark',
    colors: {
      primary: '#10b981',
      secondary: '#059669',
      accent: '#14b8a6',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#0f172a',
      bgSecondary: '#1e293b',
      bgTertiary: '#334155',
      textPrimary: '#f1f5f9',
      textSecondary: '#cbd5e1',
      textMuted: '#94a3b8',
      borderLight: '#334155',
      borderMedium: '#475569',
      sidebarBg: '#0f172a',
      sidebarText: '#e2e8f0',
      sidebarHover: '#1e293b',
      sidebarActive: '#10b981',
      headerBg: '#1e293b',
      headerText: '#f1f5f9',
      cardBg: '#1e293b',
      cardBorder: '#334155',
      cardShadow: 'rgba(0, 0, 0, 0.3)',
    }
  },
  ocean: {
    id: 'ocean',
    name: 'المحيط',
    nameEn: 'Ocean',
    mode: 'light',
    colors: {
      primary: '#0891b2',
      secondary: '#06b6d4',
      accent: '#14b8a6',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0ea5e9',
      bgPrimary: '#ffffff',
      bgSecondary: '#ecfeff',
      bgTertiary: '#cffafe',
      textPrimary: '#164e63',
      textSecondary: '#0e7490',
      textMuted: '#67e8f9',
      borderLight: '#a5f3fc',
      borderMedium: '#67e8f9',
      sidebarBg: '#164e63',
      sidebarText: '#ecfeff',
      sidebarHover: '#155e75',
      sidebarActive: '#06b6d4',
      headerBg: '#ffffff',
      headerText: '#164e63',
      cardBg: '#ffffff',
      cardBorder: '#a5f3fc',
      cardShadow: 'rgba(8, 145, 178, 0.1)',
    }
  },
  forest: {
    id: 'forest',
    name: 'الغابة',
    nameEn: 'Forest',
    mode: 'light',
    colors: {
      primary: '#059669',
      secondary: '#10b981',
      accent: '#34d399',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#ffffff',
      bgSecondary: '#ecfdf5',
      bgTertiary: '#d1fae5',
      textPrimary: '#064e3b',
      textSecondary: '#047857',
      textMuted: '#6ee7b7',
      borderLight: '#a7f3d0',
      borderMedium: '#6ee7b7',
      sidebarBg: '#064e3b',
      sidebarText: '#ecfdf5',
      sidebarHover: '#065f46',
      sidebarActive: '#10b981',
      headerBg: '#ffffff',
      headerText: '#064e3b',
      cardBg: '#ffffff',
      cardBorder: '#a7f3d0',
      cardShadow: 'rgba(5, 150, 105, 0.1)',
    }
  },
  steel: {
    id: 'steel',
    name: 'الفولاذي',
    nameEn: 'Steel',
    mode: 'light',
    colors: {
      primary: '#475569',
      secondary: '#64748b',
      accent: '#94a3b8',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#ffffff',
      bgSecondary: '#f8fafc',
      bgTertiary: '#f1f5f9',
      textPrimary: '#1e293b',
      textSecondary: '#475569',
      textMuted: '#94a3b8',
      borderLight: '#e2e8f0',
      borderMedium: '#cbd5e1',
      sidebarBg: '#1e293b',
      sidebarText: '#f1f5f9',
      sidebarHover: '#334155',
      sidebarActive: '#64748b',
      headerBg: '#ffffff',
      headerText: '#1e293b',
      cardBg: '#ffffff',
      cardBorder: '#e2e8f0',
      cardShadow: 'rgba(71, 85, 105, 0.1)',
    }
  },
  navy: {
    id: 'navy',
    name: 'الكحلي',
    nameEn: 'Navy',
    mode: 'light',
    colors: {
      primary: '#1e3a5f',
      secondary: '#2563eb',
      accent: '#3b82f6',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#ffffff',
      bgSecondary: '#f0f9ff',
      bgTertiary: '#e0f2fe',
      textPrimary: '#0c4a6e',
      textSecondary: '#0369a1',
      textMuted: '#7dd3fc',
      borderLight: '#bae6fd',
      borderMedium: '#7dd3fc',
      sidebarBg: '#0c4a6e',
      sidebarText: '#f0f9ff',
      sidebarHover: '#075985',
      sidebarActive: '#0ea5e9',
      headerBg: '#ffffff',
      headerText: '#0c4a6e',
      cardBg: '#ffffff',
      cardBorder: '#bae6fd',
      cardShadow: 'rgba(30, 58, 95, 0.1)',
    }
  },
  charcoal: {
    id: 'charcoal',
    name: 'الفحمي',
    nameEn: 'Charcoal',
    mode: 'dark',
    colors: {
      primary: '#10b981',
      secondary: '#059669',
      accent: '#14b8a6',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#18181b',
      bgSecondary: '#27272a',
      bgTertiary: '#3f3f46',
      textPrimary: '#fafafa',
      textSecondary: '#d4d4d8',
      textMuted: '#a1a1aa',
      borderLight: '#3f3f46',
      borderMedium: '#52525b',
      sidebarBg: '#18181b',
      sidebarText: '#fafafa',
      sidebarHover: '#27272a',
      sidebarActive: '#10b981',
      headerBg: '#27272a',
      headerText: '#fafafa',
      cardBg: '#27272a',
      cardBorder: '#3f3f46',
      cardShadow: 'rgba(0, 0, 0, 0.4)',
    }
  },
  bronze: {
    id: 'bronze',
    name: 'البرونزي',
    nameEn: 'Bronze',
    mode: 'light',
    colors: {
      primary: '#92400e',
      secondary: '#b45309',
      accent: '#d97706',
      success: '#22c55e',
      warning: '#f59e0b',
      danger: '#ef4444',
      info: '#0891b2',
      bgPrimary: '#ffffff',
      bgSecondary: '#fffbeb',
      bgTertiary: '#fef3c7',
      textPrimary: '#78350f',
      textSecondary: '#92400e',
      textMuted: '#fcd34d',
      borderLight: '#fde68a',
      borderMedium: '#fcd34d',
      sidebarBg: '#78350f',
      sidebarText: '#fffbeb',
      sidebarHover: '#92400e',
      sidebarActive: '#d97706',
      headerBg: '#ffffff',
      headerText: '#78350f',
      cardBg: '#ffffff',
      cardBorder: '#fde68a',
      cardShadow: 'rgba(146, 64, 14, 0.1)',
    }
  }
};

// الثيم الافتراضي
const defaultTheme = presetThemes.default;


export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState(defaultTheme);
  const [customThemes, setCustomThemes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTheme();
  }, []);

  useEffect(() => {
    applyTheme(currentTheme);
  }, [currentTheme]);

  const loadTheme = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await api.get('/settings/theme');
          if (response.data?.theme) {
            setCurrentTheme(response.data.theme);
            if (response.data.customThemes) {
              setCustomThemes(response.data.customThemes);
            }
            setLoading(false);
            return;
          }
        } catch (e) {
          console.log('Theme not available from server');
        }
      }

      const savedTheme = localStorage.getItem('appTheme');
      const savedCustomThemes = localStorage.getItem('customThemes');
      
      if (savedTheme) {
        const parsed = JSON.parse(savedTheme);
        setCurrentTheme(parsed);
      }
      
      if (savedCustomThemes) {
        setCustomThemes(JSON.parse(savedCustomThemes));
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    } finally {
      setLoading(false);
    }
  };

  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#059669');
    return result 
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '5, 150, 105';
  };

  const applyTheme = useCallback((theme) => {
    if (!theme || !theme.colors) return;
    
    const root = document.documentElement;
    const colors = theme.colors;

    root.style.setProperty('--color-primary', colors.primary);
    root.style.setProperty('--color-secondary', colors.secondary);
    root.style.setProperty('--color-accent', colors.accent);
    root.style.setProperty('--color-success', colors.success);
    root.style.setProperty('--color-warning', colors.warning);
    root.style.setProperty('--color-danger', colors.danger);
    root.style.setProperty('--color-info', colors.info);

    root.style.setProperty('--color-primary-rgb', hexToRgb(colors.primary));
    root.style.setProperty('--color-secondary-rgb', hexToRgb(colors.secondary));
    root.style.setProperty('--color-accent-rgb', hexToRgb(colors.accent));

    root.style.setProperty('--bg-primary', colors.bgPrimary);
    root.style.setProperty('--bg-secondary', colors.bgSecondary);
    root.style.setProperty('--bg-tertiary', colors.bgTertiary);

    root.style.setProperty('--text-primary', colors.textPrimary);
    root.style.setProperty('--text-secondary', colors.textSecondary);
    root.style.setProperty('--text-muted', colors.textMuted);

    root.style.setProperty('--border-light', colors.borderLight);
    root.style.setProperty('--border-medium', colors.borderMedium);

    root.style.setProperty('--sidebar-bg', colors.sidebarBg);
    root.style.setProperty('--sidebar-text', colors.sidebarText);
    root.style.setProperty('--sidebar-hover', colors.sidebarHover);
    root.style.setProperty('--sidebar-active', colors.sidebarActive);

    root.style.setProperty('--header-bg', colors.headerBg);
    root.style.setProperty('--header-text', colors.headerText);

    root.style.setProperty('--card-bg', colors.cardBg);
    root.style.setProperty('--card-border', colors.cardBorder);
    root.style.setProperty('--card-shadow', colors.cardShadow);

    if (theme.mode === 'dark') {
      document.body.classList.add('dark-mode');
      document.body.classList.remove('light-mode');
    } else {
      document.body.classList.add('light-mode');
      document.body.classList.remove('dark-mode');
    }

    console.log('✅ تم تطبيق الثيم:', theme.name);
  }, []);

  const changeTheme = useCallback(async (themeId) => {
    const theme = presetThemes[themeId] || customThemes.find(t => t.id === themeId);
    if (!theme) return;

    setCurrentTheme(theme);
    localStorage.setItem('appTheme', JSON.stringify(theme));

    try {
      await api.put('/settings/theme', { theme });
    } catch (e) {
      console.log('Saved locally only');
    }
  }, [customThemes]);

  const updateThemeColors = useCallback(async (newColors) => {
    if (!currentTheme || !currentTheme.colors) return;
    
    const updated = {
      ...currentTheme,
      colors: { ...currentTheme.colors, ...newColors }
    };
    
    setCurrentTheme(updated);
    localStorage.setItem('appTheme', JSON.stringify(updated));

    try {
      await api.put('/settings/theme', { theme: updated });
    } catch (e) {
      console.log('Saved locally only');
    }
  }, [currentTheme]);

  const saveCustomTheme = useCallback(async (theme) => {
    const newTheme = {
      ...theme,
      id: `custom_${Date.now()}`,
      isCustom: true
    };
    
    const updated = [...customThemes, newTheme];
    setCustomThemes(updated);
    localStorage.setItem('customThemes', JSON.stringify(updated));

    try {
      await api.put('/settings/custom-themes', { customThemes: updated });
    } catch (e) {
      console.log('Saved locally only');
    }

    return newTheme;
  }, [customThemes]);

  const deleteCustomTheme = useCallback(async (themeId) => {
    const updated = customThemes.filter(t => t.id !== themeId);
    setCustomThemes(updated);
    localStorage.setItem('customThemes', JSON.stringify(updated));

    try {
      await api.put('/settings/custom-themes', { customThemes: updated });
    } catch (e) {
      console.log('Saved locally only');
    }
  }, [customThemes]);

  const resetToDefault = useCallback(async () => {
    setCurrentTheme(defaultTheme);
    localStorage.setItem('appTheme', JSON.stringify(defaultTheme));

    try {
      await api.put('/settings/theme', { theme: defaultTheme });
    } catch (e) {
      console.log('Saved locally only');
    }
  }, []);

  return (
    <ThemeContext.Provider value={{
      currentTheme: currentTheme || defaultTheme,
      presetThemes,
      customThemes,
      loading,
      changeTheme,
      updateThemeColors,
      saveCustomTheme,
      deleteCustomTheme,
      resetToDefault,
      applyTheme
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export default ThemeContext;
