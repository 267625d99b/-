import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import ThemeToggle from '../common/ThemeToggle';
import { useTheme } from '../../contexts/ThemeContext';

const Layout = () => {
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};

  return (
    <div 
      className="flex h-screen transition-colors duration-300"
      style={{ backgroundColor: colors.bgSecondary || 'var(--bg-secondary)' }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main 
          className="flex-1 overflow-y-auto p-6 transition-colors duration-300"
          style={{ backgroundColor: colors.bgSecondary || 'var(--bg-secondary)' }}
        >
          <Outlet />
        </main>
      </div>
      
      {/* زر تبديل الثيمات العائم */}
      <ThemeToggle />
    </div>
  );
};

export default Layout;
