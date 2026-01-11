import { useState, useCallback, useContext } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { FiLogOut, FiUser, FiSun, FiMoon, FiSearch, FiCommand } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../common/NotificationBell';
import GlobalSearch, { useGlobalSearchShortcut } from '../common/GlobalSearch';
import ThemeContext, { presetThemes } from '../../contexts/ThemeContext';

const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const themeContext = useContext(ThemeContext);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // التحقق من وجود الـ context
  const currentTheme = themeContext?.currentTheme || presetThemes.default;
  const changeTheme = themeContext?.changeTheme || (() => {});

  // اختصار Cmd+K للبحث
  useGlobalSearchShortcut(useCallback(() => setIsSearchOpen(true), []));

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // تبديل الوضع الليلي/النهاري
  const toggleDarkMode = () => {
    if (currentTheme.mode === 'dark') {
      changeTheme('default');
    } else {
      changeTheme('dark');
    }
  };

  const colors = currentTheme?.colors || {};

  return (
    <>
      <header 
        className="header shadow-md px-6 py-4 transition-colors duration-300"
        style={{ 
          backgroundColor: colors.headerBg || 'var(--header-bg)',
          color: colors.headerText || 'var(--header-text)'
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 
              className="text-2xl font-bold"
              style={{ color: colors.textPrimary || 'var(--text-primary)' }}
            >
              مرحباً، {user?.name || user?.username || 'المستخدم'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            {/* زر البحث الشامل */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all hover:scale-105"
              style={{ 
                backgroundColor: colors.bgTertiary || 'var(--bg-tertiary)',
                color: colors.textSecondary || 'var(--text-secondary)'
              }}
              title="بحث (Ctrl+K)"
            >
              <FiSearch className="w-4 h-4" />
              <span className="text-sm hidden sm:inline">بحث...</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 px-2 py-0.5 bg-white/50 dark:bg-gray-600/50 rounded text-xs">
                <FiCommand className="w-3 h-3" />K
              </kbd>
            </button>

            {/* زر تبديل الوضع */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg transition-all hover:scale-110"
              style={{ 
                backgroundColor: colors.bgTertiary || 'var(--bg-tertiary)',
                color: colors.textSecondary || 'var(--text-secondary)'
              }}
              title={currentTheme.mode === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {currentTheme.mode === 'dark' ? (
                <FiSun className="w-5 h-5 text-yellow-400" />
              ) : (
                <FiMoon className="w-5 h-5" />
              )}
            </button>

            <NotificationBell />
            
            <div 
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ 
                backgroundColor: colors.bgTertiary || 'var(--bg-tertiary)',
                color: colors.textSecondary || 'var(--text-secondary)'
              }}
            >
              <FiUser />
              <span className="text-sm font-medium">{user?.role || 'مدير'}</span>
            </div>
            
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-white"
              style={{ backgroundColor: colors.danger || 'var(--color-danger)' }}
            >
              <FiLogOut />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* نافذة البحث الشامل */}
      <GlobalSearch 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
      />
    </>
  );
};

export default Header;
