import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useSelector } from 'react-redux';
import { BrandingProvider } from './contexts/BrandingContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SystemSettingsProvider } from './contexts/SystemSettingsContext';
import Layout from './components/Layout/Layout';
import Login from './pages/Login';
import ErrorBoundary from './components/common/ErrorBoundary';
import OfflineIndicator from './components/common/OfflineIndicator';
import PWAInstallPrompt from './components/common/PWAInstallPrompt';
import SessionTimeout from './components/common/SessionTimeout';
// import './styles/responsive.css'; // مؤقتاً معطل

// ==================== Lazy Loading للصفحات ====================
// الصفحات الرئيسية - تحميل فوري
const Dashboard = lazy(() => import('./pages/Dashboard'));

// الصفحات الثانوية - تحميل عند الحاجة
const Drivers = lazy(() => import('./pages/Drivers'));
const DriverProfile = lazy(() => import('./pages/DriverProfile'));
const Vehicles = lazy(() => import('./pages/Vehicles'));
const VehicleProfile = lazy(() => import('./pages/VehicleProfile'));
const Payments = lazy(() => import('./pages/Payments'));
const Debts = lazy(() => import('./pages/Debts'));
const OwnershipVehicles = lazy(() => import('./pages/OwnershipVehicles'));
const Expenses = lazy(() => import('./pages/Expenses'));
const Maintenance = lazy(() => import('./pages/Maintenance'));
const Insurance = lazy(() => import('./pages/Insurance'));
const Licenses = lazy(() => import('./pages/Licenses'));

// الصفحات الثقيلة - تحميل متأخر
const Analytics = lazy(() => import('./pages/Analytics'));
const Reports = lazy(() => import('./pages/Reports'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));
const DriversContracts = lazy(() => import('./pages/DriversContracts'));
const Accidents = lazy(() => import('./pages/Accidents'));
const SystemHealth = lazy(() => import('./pages/SystemHealth'));

// ==================== Loading Component ====================
const PageLoader = () => (
  <div className="flex items-center justify-center h-full min-h-[400px]">
    <div className="text-center">
      {/* Ripple Loader */}
      <div className="loader mx-auto mb-4"></div>
      <p style={{ color: 'var(--text-secondary, #4b5563)' }} className="font-medium">جاري التحميل...</p>
    </div>
    
    <style>{`
      .loader {
        width: 48px;
        height: 48px;
        display: inline-block;
        position: relative;
      }
      .loader::after,
      .loader::before {
        content: '';
        box-sizing: border-box;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        border: 3px solid var(--color-primary, #3B82F6);
        position: absolute;
        left: 0;
        top: 0;
        animation: animloader 2s linear infinite;
      }
      .loader::after {
        border-color: var(--color-secondary, #10b981);
        animation-delay: 1s;
      }
      @keyframes animloader {
        0% {
          transform: scale(0);
          opacity: 1;
        }
        100% {
          transform: scale(1);
          opacity: 0;
        }
      }
    `}</style>
  </div>
);

// ==================== Skeleton Loading ====================
const SkeletonLoader = ({ type = 'page' }) => {
  if (type === 'table') {
    return (
      <div className="p-4">
        {/* شريط البحث */}
        <div className="flex gap-4 mb-6">
          <div className="h-10 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-lg flex-1 animate-shimmer"></div>
          <div className="h-10 w-32 bg-gradient-to-r from-blue-200 via-blue-100 to-blue-200 rounded-lg animate-shimmer"></div>
        </div>
        
        {/* رأس الجدول */}
        <div className="h-12 bg-gradient-to-r from-gray-300 via-gray-200 to-gray-300 rounded-t-lg mb-1 animate-shimmer"></div>
        
        {/* صفوف الجدول */}
        {[...Array(6)].map((_, i) => (
          <div 
            key={i} 
            className="h-16 bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100 rounded mb-1 animate-shimmer"
            style={{ animationDelay: `${i * 100}ms` }}
          ></div>
        ))}
        
        <style>{`
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
          .animate-shimmer {
            background-size: 200% 100%;
            animation: shimmer 1.5s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  }
  
  return (
    <div className="p-6">
      {/* العنوان */}
      <div className="h-8 bg-gradient-to-r from-gray-300 via-gray-200 to-gray-300 rounded w-1/4 mb-6 animate-shimmer"></div>
      
      {/* البطاقات الإحصائية */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div 
            key={i} 
            className="h-28 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 rounded-xl animate-shimmer"
            style={{ animationDelay: `${i * 150}ms` }}
          >
            <div className="p-4">
              <div className="h-4 bg-gray-300 rounded w-1/2 mb-3"></div>
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            </div>
          </div>
        ))}
      </div>
      
      {/* المحتوى الرئيسي */}
      <div className="h-72 bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 rounded-xl animate-shimmer"></div>
      
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .animate-shimmer {
          background-size: 200% 100%;
          animation: shimmer 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);

  return (
    <ThemeProvider>
      <BrandingProvider>
        <SystemSettingsProvider>
          <ErrorBoundary>
            <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <ToastContainer 
                position="top-right" 
                autoClose={3000}
                limit={3}
                newestOnTop
                closeOnClick
                pauseOnFocusLoss={false}
              />
              {/* مؤشر حالة الاتصال */}
              <OfflineIndicator position="bottom" autoHide={true} />
              {/* نافذة تثبيت PWA */}
              <PWAInstallPrompt />
              {/* تحذير انتهاء الجلسة */}
              {isAuthenticated && <SessionTimeout warningMinutes={5} inactivityMinutes={30} />}
              <Routes>
                <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
                <Route path="/" element={isAuthenticated ? <Layout /> : <Navigate to="/login" />}>
                <Route index element={
                  <Suspense fallback={<SkeletonLoader />}>
                    <Dashboard />
                  </Suspense>
                } />
                <Route path="drivers" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Drivers />
                  </Suspense>
                } />
                <Route path="drivers/:id" element={
                  <Suspense fallback={<PageLoader />}>
                    <DriverProfile />
                  </Suspense>
                } />
                <Route path="vehicles" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Vehicles />
                  </Suspense>
                } />
                <Route path="vehicles/:id" element={
                  <Suspense fallback={<PageLoader />}>
                    <VehicleProfile />
                  </Suspense>
                } />
                <Route path="payments" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Payments />
                  </Suspense>
                } />
                <Route path="debts" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Debts />
                  </Suspense>
                } />
                <Route path="ownership-vehicles" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <OwnershipVehicles />
                  </Suspense>
                } />
                <Route path="expenses" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Expenses />
                  </Suspense>
                } />
                <Route path="maintenance" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Maintenance />
                  </Suspense>
                } />
                <Route path="insurance" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Insurance />
                  </Suspense>
                } />
                <Route path="licenses" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Licenses />
                  </Suspense>
                } />
                <Route path="analytics" element={
                  <Suspense fallback={<SkeletonLoader />}>
                    <Analytics />
                  </Suspense>
                } />
                <Route path="reports" element={
                  <Suspense fallback={<SkeletonLoader />}>
                    <Reports />
                  </Suspense>
                } />
                <Route path="notifications" element={
                  <Suspense fallback={<PageLoader />}>
                    <Notifications />
                  </Suspense>
                } />
                <Route path="contracts" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <DriversContracts />
                  </Suspense>
                } />
                <Route path="accidents" element={
                  <Suspense fallback={<SkeletonLoader type="table" />}>
                    <Accidents />
                  </Suspense>
                } />
                <Route path="settings" element={
                  <Suspense fallback={<PageLoader />}>
                    <Settings />
                  </Suspense>
                } />
                <Route path="system-health" element={
                  <Suspense fallback={<PageLoader />}>
                    <SystemHealth />
                  </Suspense>
                } />
              </Route>
            </Routes>
          </Router>
        </ErrorBoundary>
        </SystemSettingsProvider>
      </BrandingProvider>
    </ThemeProvider>
  );
}

export default App;
