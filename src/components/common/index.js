// تصدير جميع المكونات المشتركة
export { default as ConfirmModal } from './ConfirmModal';
export { default as DataTable } from './DataTable';
export { default as EmptyState } from './EmptyState';
export { default as FileUpload } from './FileUpload';
export { default as LoadingSpinner } from './LoadingSpinner';
export { default as NotificationBell } from './NotificationBell';
export { default as Pagination, SimplePagination, LoadMoreButton } from './Pagination';
export { default as ProtectedComponent } from './ProtectedComponent';
export { default as StatsCard } from './StatsCard';
export { default as ThemedCard } from './ThemedCard';
export { default as ThemeToggle } from './ThemeToggle';

// Skeleton Loaders
export {
  default as Skeleton,
  TextSkeleton,
  ImageSkeleton,
  CardSkeleton,
  StatsSkeleton,
  TableSkeleton,
  ListSkeleton,
  ChartSkeleton,
  PageSkeleton,
  DashboardSkeleton,
} from './SkeletonLoader';

// UI Components
export { default as Button, ButtonGroup, IconButton } from './Button';
export { default as Input, SearchInput, Textarea, Select } from './Input';
export { default as Modal, ConfirmDialog } from './Modal';
export { default as Toast, ToastContainer } from './Toast';
export { default as Card, StatsCard as StatCard, GradientCard } from './Card';

// Error Handling
export { default as ErrorBoundary, ErrorMessage, EmptyState as EmptyStateError, LoadingError } from './ErrorBoundary';
export { default as ErrorDisplay, FullPageError, InlineError, Alert } from './ErrorDisplay';

// Offline Support
export { default as OfflineIndicator, OfflineFallback, PendingRequestsBadge } from './OfflineIndicator';

// PWA
export { default as PWAInstallPrompt } from './PWAInstallPrompt';

// Mobile Navigation
export { default as MobileNav, MobileMenuButton, SidebarOverlay } from './MobileNav';

// Virtual List & Performance
export { default as VirtualList, VirtualGrid, InfiniteList } from './VirtualList';

// Optimized Image
export { default as OptimizedImage, Avatar, VehicleImage } from './OptimizedImage';

// Optimized Table
export { default as OptimizedTable } from './OptimizedTable';

// Security Components
export { default as PasswordStrengthMeter } from './PasswordStrengthMeter';
export { default as SessionTimeout } from './SessionTimeout';

// Search Components
export { default as GlobalSearch, SearchButton, useGlobalSearchShortcut } from './GlobalSearch';

