import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  FiHome, FiUsers, FiTruck, FiDollarSign, FiSettings,
  FiFileText, FiTool, FiShield, FiBell
} from 'react-icons/fi';

/**
 * شريط التنقل السفلي للموبايل
 */
const MobileNav = memo(() => {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', icon: FiHome, label: 'الرئيسية' },
    { path: '/drivers', icon: FiUsers, label: 'السائقين' },
    { path: '/vehicles', icon: FiTruck, label: 'المركبات' },
    { path: '/payments', icon: FiDollarSign, label: 'المدفوعات' },
    { path: '/settings', icon: FiSettings, label: 'الإعدادات' },
  ];

  return (
    <nav className="bottom-nav md:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path || 
                        location.pathname.startsWith(item.path + '/');
        
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={`bottom-nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
});

MobileNav.displayName = 'MobileNav';

/**
 * زر القائمة للموبايل
 */
export const MobileMenuButton = memo(({ onClick, isOpen }) => (
  <button
    onClick={onClick}
    className="mobile-menu-btn p-2 rounded-lg hover:bg-gray-100 transition-colors md:hidden"
    aria-label={isOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
  >
    <div className="w-6 h-5 relative flex flex-col justify-between">
      <span 
        className={`w-full h-0.5 bg-gray-600 rounded transition-all ${
          isOpen ? 'rotate-45 translate-y-2' : ''
        }`} 
      />
      <span 
        className={`w-full h-0.5 bg-gray-600 rounded transition-all ${
          isOpen ? 'opacity-0' : ''
        }`} 
      />
      <span 
        className={`w-full h-0.5 bg-gray-600 rounded transition-all ${
          isOpen ? '-rotate-45 -translate-y-2' : ''
        }`} 
      />
    </div>
  </button>
));

MobileMenuButton.displayName = 'MobileMenuButton';

/**
 * Overlay للـ Sidebar على الموبايل
 */
export const SidebarOverlay = memo(({ isVisible, onClick }) => (
  <div 
    className={`sidebar-overlay ${isVisible ? 'visible' : ''}`}
    onClick={onClick}
    aria-hidden="true"
  />
));

SidebarOverlay.displayName = 'SidebarOverlay';

export default MobileNav;
