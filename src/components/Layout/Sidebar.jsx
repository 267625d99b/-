import { NavLink } from 'react-router-dom';
import { FiHome, FiUsers, FiTruck, FiDollarSign, FiBell, FiSettings, FiCreditCard, FiAward, FiBarChart2, FiFileText, FiTrendingDown, FiTool, FiShield, FiClipboard, FiActivity } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { useBranding } from '../../contexts/BrandingContext';
import { useTheme } from '../../contexts/ThemeContext';

const Sidebar = () => {
  const { branding } = useBranding();
  const { currentTheme } = useTheme();
  
  const menuItems = [
    { path: '/', icon: FiHome, label: 'لوحة التحكم' },
    { path: '/drivers', icon: FiUsers, label: 'السائقين' },
    { path: '/vehicles', icon: FiTruck, label: 'المركبات' },
    { path: '/contracts', icon: FiClipboard, label: 'العقود' },
    { path: '/payments', icon: FiDollarSign, label: 'المدفوعات' },
    { path: '/debts', icon: FiCreditCard, label: 'الديون' },
    { path: '/ownership-vehicles', icon: FiAward, label: 'التمليك' },
    { path: '/expenses', icon: FiTrendingDown, label: 'المصروفات' },
    { path: '/maintenance', icon: FiTool, label: 'الصيانة' },
    { path: '/insurance', icon: FiShield, label: 'التأمين' },
    { path: '/licenses', icon: FiFileText, label: 'الرخص' },
    { path: '/analytics', icon: FiBarChart2, label: 'التحليلات' },
    { path: '/reports', icon: FiFileText, label: 'التقارير' },
    { path: '/notifications', icon: FiBell, label: 'الإشعارات' },
    { path: '/settings', icon: FiSettings, label: 'الإعدادات' },
    { path: '/system-health', icon: FiActivity, label: 'فحص النظام' },
  ];

  // اسم الشركة
  const companyName = branding?.company_name || 'نظام إدارة السائقين';
  const companySlogan = branding?.company_slogan || '';
  const logo = branding?.logo || '';

  // ألوان الشريط الجانبي من الثيم
  const colors = currentTheme?.colors || {};

  return (
    <motion.aside
      initial={{ x: -250 }}
      animate={{ x: 0 }}
      className="sidebar w-64 shadow-xl h-screen flex flex-col transition-colors duration-300"
      style={{ 
        backgroundColor: colors.sidebarBg || 'var(--sidebar-bg)',
        color: colors.sidebarText || 'var(--sidebar-text)'
      }}
    >
      {/* الهيدر */}
      <div 
        className="p-5 border-b transition-colors duration-300"
        style={{ borderColor: colors.sidebarHover || 'var(--sidebar-hover)' }}
      >
        {logo ? (
          <div className="flex flex-col items-center">
            <img src={logo} alt="Logo" className="h-12 mb-2" />
            <h1 className="text-lg font-bold text-center">{companyName}</h1>
          </div>
        ) : (
          <h1 className="text-xl font-bold">{companyName}</h1>
        )}
        {companySlogan && (
          <p className="text-xs mt-1 text-center opacity-70">{companySlogan}</p>
        )}
      </div>

      {/* القائمة */}
      <div className="flex-1 overflow-y-auto p-3">
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => 'sidebar-item block'}
              style={({ isActive }) => ({
                backgroundColor: isActive 
                  ? (colors.sidebarActive || 'var(--sidebar-active)') 
                  : 'transparent',
                color: isActive 
                  ? '#ffffff' 
                  : (colors.sidebarText || 'var(--sidebar-text)'),
                borderRadius: '0.5rem',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                transition: 'all 0.2s ease',
                boxShadow: isActive ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none'
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.backgroundColor = colors.sidebarHover || 'var(--sidebar-hover)';
                }
              }}
              onMouseLeave={(e) => {
                const isActive = e.currentTarget.getAttribute('aria-current') === 'page';
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <item.icon className="text-xl" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* الفوتر */}
      <div 
        className="p-3 border-t text-center text-xs opacity-60"
        style={{ borderColor: colors.sidebarHover || 'var(--sidebar-hover)' }}
      >
        الإصدار 2.0
      </div>
    </motion.aside>
  );
};

export default Sidebar;
