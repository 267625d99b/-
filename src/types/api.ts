/**
 * أنواع API والاستجابات
 */

// استجابة API العامة
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: string[];
}

// استجابة القائمة مع الترقيم
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// معاملات الترقيم
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// معاملات البحث
export interface SearchParams extends PaginationParams {
  q?: string;
  category?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

// استجابة تسجيل الدخول
export interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    role: string;
    name: string;
    email: string;
    totp_enabled?: boolean;
  };
  requireTOTP?: boolean;
  userId?: number;
}

// معاملات تسجيل الدخول
export interface LoginParams {
  username: string;
  password: string;
  totpCode?: string;
}

// إحصائيات لوحة التحكم
export interface DashboardStats {
  totalDrivers: number;
  activeDrivers: number;
  totalVehicles: number;
  activeVehicles: number;
  totalPayments: number;
  pendingPayments: number;
  overduePayments: number;
  totalRevenue: number;
  monthlyRevenue: number;
  expiringInsurance: number;
  expiringLicenses: number;
  upcomingMaintenance: number;
}

// إحصائيات التأمين
export interface InsuranceStats {
  total: number;
  active: number;
  warning: number;
  urgent: number;
  expired: number;
  total_cost: number;
}

// نتائج البحث
export interface SearchResult {
  id: number;
  title: string;
  subtitle?: string;
  category: 'drivers' | 'vehicles' | 'payments' | 'contracts';
  data?: Record<string, unknown>;
}

// خطأ API
export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  errors?: Record<string, string[]>;
}
