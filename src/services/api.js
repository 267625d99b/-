import axios from 'axios';
import { apiCache, cachedFetch, invalidateCache } from './apiCache';

// إنشاء instance من axios
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 ثانية timeout
});

// دالة للتحقق من انتهاء Token
const isTokenExpiringSoon = (token) => {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiryTime = payload.exp * 1000;
    const fiveMinutes = 5 * 60 * 1000;
    return Date.now() > expiryTime - fiveMinutes;
  } catch {
    return false;
  }
};

// دالة لتجديد Token
const refreshToken = async () => {
  try {
    const response = await api.post('/auth/refresh');
    if (response.data?.token) {
      localStorage.setItem('token', response.data.token);
      const auth = localStorage.getItem('auth');
      if (auth) {
        const parsedAuth = JSON.parse(auth);
        parsedAuth.token = response.data.token;
        localStorage.setItem('auth', JSON.stringify(parsedAuth));
      }
      return response.data.token;
    }
  } catch (error) {
    console.error('فشل تجديد Token:', error);
  }
  return null;
};

// إضافة التوكن تلقائياً لكل طلب
api.interceptors.request.use(
  async (config) => {
    let token = localStorage.getItem('token');
    
    if (!token) {
      const auth = localStorage.getItem('auth');
      if (auth) {
        try {
          const parsedAuth = JSON.parse(auth);
          token = parsedAuth.token;
        } catch (e) {
          console.error('خطأ في قراءة auth:', e);
        }
      }
    }
    
    // تجديد Token إذا كان على وشك الانتهاء
    if (token && isTokenExpiringSoon(token) && !config.url?.includes('/auth/refresh')) {
      const newToken = await refreshToken();
      if (newToken) {
        token = newToken;
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// رسائل الخطأ بالعربية
const errorMessages = {
  400: 'طلب غير صالح',
  401: 'غير مخول للوصول',
  403: 'ممنوع الوصول',
  404: 'المورد غير موجود',
  422: 'بيانات غير صالحة',
  429: 'تم تجاوز الحد المسموح من الطلبات',
  500: 'خطأ في الخادم',
  502: 'خطأ في البوابة',
  503: 'الخدمة غير متاحة',
  504: 'انتهت مهلة البوابة'
};

// معالجة الأخطاء
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // تحويل رسائل الخطأ للعربية
    if (error.response) {
      const status = error.response.status;
      // استخدم الرسالة العربية من السيرفر أو الرسالة الافتراضية
      const serverMessage = error.response.data?.message;
      const isArabic = serverMessage && /[\u0600-\u06FF]/.test(serverMessage);
      
      if (!isArabic) {
        error.response.data = {
          ...error.response.data,
          message: errorMessages[status] || `خطأ ${status}`
        };
      }
      
      // تحديث error.message أيضاً
      error.message = error.response.data.message;
    } else if (error.request) {
      error.message = 'خطأ في الاتصال بالخادم';
    } else {
      error.message = 'حدث خطأ غير متوقع';
    }
    
    // محاولة تجديد Token عند 401
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const newToken = await refreshToken();
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }
      
      // فشل التجديد - تسجيل الخروج
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('token');
        localStorage.removeItem('auth');
        apiCache.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==================== Helper Functions ====================
const buildQuery = (params) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v != null && v !== '')
  );
  return new URLSearchParams(cleanParams).toString();
};

// ==================== Auth APIs ====================
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => {
    apiCache.clear();
    localStorage.removeItem('token');
    localStorage.removeItem('auth');
  }
};

// ==================== Dashboard APIs ====================
export const dashboardAPI = {
  getStats: (forceRefresh = false) => 
    cachedFetch('/dashboard/stats', () => api.get('/dashboard/stats'), { forceRefresh }),
  getCharts: (forceRefresh = false) => 
    cachedFetch('/dashboard/charts', () => api.get('/dashboard/charts'), { forceRefresh }),
  getTopDrivers: (limit = 5) => api.get(`/dashboard/top-drivers?limit=${limit}`),
  getPendingPayments: (limit = 5) => api.get(`/dashboard/pending-payments?limit=${limit}`),
  getAlerts: () => api.get('/dashboard/alerts'),
};

// ==================== Drivers APIs ====================
export const driversAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/drivers', () => api.get('/drivers?limit=10000'), { forceRefresh }),
  getOne: (id) => api.get(`/drivers/${id}`),
  create: (data) => {
    invalidateCache('drivers');
    return api.post('/drivers', data);
  },
  update: (id, data) => {
    invalidateCache('drivers');
    return api.put(`/drivers/${id}`, data);
  },
  delete: (id) => {
    invalidateCache('drivers');
    return api.delete(`/drivers/${id}`);
  },
  getAllPaginated: (params = {}) => {
    const { page = 1, limit = 50, search = '', status = '' } = params;
    const query = buildQuery({ page, limit, search, status });
    return api.get(`/drivers?${query}`);
  },
};

// ==================== Vehicles APIs ====================
export const vehiclesAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/vehicles', () => api.get('/vehicles?limit=10000'), { forceRefresh }),
  getOne: (id) => api.get(`/vehicles/${id}`),
  create: (data) => {
    invalidateCache('vehicles');
    return api.post('/vehicles', data);
  },
  update: (id, data) => {
    invalidateCache('vehicles');
    return api.put(`/vehicles/${id}`, data);
  },
  delete: (id) => {
    invalidateCache('vehicles');
    return api.delete(`/vehicles/${id}`);
  },
  assign: (vehicleId, driverId) => {
    invalidateCache(['vehicles', 'drivers']);
    return api.post(`/vehicles/${vehicleId}/assign`, { driver_id: driverId });
  },
  unassign: (vehicleId) => {
    invalidateCache(['vehicles', 'drivers']);
    return api.post(`/vehicles/${vehicleId}/unassign`);
  },
  getAllPaginated: (params = {}) => {
    const { page = 1, limit = 50, search = '', status = '' } = params;
    const query = buildQuery({ page, limit, search, status });
    return api.get(`/vehicles?${query}`);
  },
};

// ==================== Payments APIs ====================
export const paymentsAPI = {
  getAll: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/payments${query ? '?' + query : ''}`);
  },
  getById: (id) => api.get(`/payments/${id}`),
  getOne: (id) => api.get(`/payments/${id}`),
  getByDriver: (driverId) => api.get(`/payments/driver/${driverId}`),
  getByVehicle: (vehicleId) => api.get(`/payments/vehicle/${vehicleId}`),
  create: (data) => {
    invalidateCache(['payments', 'dashboard']);
    return api.post('/payments', data);
  },
  update: (id, data) => {
    invalidateCache(['payments', 'dashboard']);
    return api.put(`/payments/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['payments', 'dashboard']);
    return api.delete(`/payments/${id}`);
  },
  markAsPaid: (id, data) => {
    invalidateCache(['payments', 'dashboard']);
    return api.put(`/payments/${id}/mark-paid`, data);
  },
  bulkMarkAsPaid: (data) => {
    invalidateCache(['payments', 'dashboard']);
    return api.post('/payments/bulk-mark-paid', data);
  },
  undoPayment: (id) => {
    invalidateCache(['payments', 'dashboard']);
    return api.put(`/payments/${id}/undo-paid`);
  },
  getStats: (forceRefresh = false) => 
    cachedFetch('/payments/stats', () => api.get('/payments/stats/summary'), { forceRefresh }),
  getMonthlyStats: () => api.get('/payments/stats/monthly'),
  getHistory: (params) => api.get('/payments/history/all', { params }),
  updateOverdue: () => api.post('/payments/update-overdue'),
  generate: (data) => {
    invalidateCache(['payments', 'dashboard']);
    return api.post('/payments/generate', data);
  },
  getReminders: (days = 7) => api.get(`/payments/reminders?days=${days}`),
  getDriverReport: (driverId, params = {}) => {
    const query = buildQuery(params);
    return api.get(`/payments/driver-report/${driverId}${query ? '?' + query : ''}`);
  },
};

// ==================== Debts APIs ====================
export const debtsAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/debts', () => api.get('/debts'), { forceRefresh }),
  getOne: (id) => api.get(`/debts/${id}`),
  create: (data) => {
    invalidateCache(['debts', 'dashboard']);
    return api.post('/debts', data);
  },
  update: (id, data) => {
    invalidateCache(['debts', 'dashboard']);
    return api.put(`/debts/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['debts', 'dashboard']);
    return api.delete(`/debts/${id}`);
  },
  payInstallment: (debtId, data) => {
    invalidateCache(['debts', 'dashboard']);
    return api.post(`/debts/${debtId}/pay-installment`, data);
  },
  getAlerts: () => api.get('/debts/alerts'),
  getTypes: () => cachedFetch('/debts/types', () => api.get('/debts/types'), { customTTL: 60 * 60 * 1000 }),
  getPaymentMethods: () => cachedFetch('/debts/payment-methods', () => api.get('/debts/payment-methods'), { customTTL: 60 * 60 * 1000 }),
  getPaymentHistory: (debtId) => api.get(`/debts/${debtId}/payment-history`),
};

// ==================== Ownership APIs ====================
export const ownershipAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/ownership', () => api.get('/ownership'), { forceRefresh }),
  getOne: (id) => api.get(`/ownership/${id}`),
  create: (data) => {
    invalidateCache(['ownership', 'dashboard']);
    return api.post('/ownership', data);
  },
  update: (id, data) => {
    invalidateCache(['ownership', 'dashboard']);
    return api.put(`/ownership/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['ownership', 'dashboard']);
    return api.delete(`/ownership/${id}`);
  },
  payInstallment: (ownershipId, data) => {
    invalidateCache(['ownership', 'dashboard']);
    return api.post(`/ownership/${ownershipId}/pay-installment`, data);
  },
};

// ==================== Notifications APIs ====================
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => {
    invalidateCache('notifications');
    return api.put(`/notifications/${id}/read`);
  },
  markAllAsRead: () => {
    invalidateCache('notifications');
    return api.put('/notifications/mark-all-read');
  },
  generate: () => {
    invalidateCache('notifications');
    return api.post('/notifications/generate');
  },
  delete: (id) => {
    invalidateCache('notifications');
    return api.delete(`/notifications/${id}`);
  },
  deleteRead: () => {
    invalidateCache('notifications');
    return api.delete('/notifications/clear/read');
  },
  deleteAll: () => {
    invalidateCache('notifications');
    return api.delete('/notifications/clear/all');
  },
  getStats: () => api.get('/notifications/stats'),
  sendSMS: (phone, template, data) => api.post('/notifications/send-sms', { phone, template, data }),
  sendBulkSMS: (phones, template, data) => api.post('/notifications/send-bulk-sms', { phones, template, data }),
  getSMSBalance: () => api.get('/notifications/sms-balance'),
  getPushPublicKey: () => api.get('/notifications/push/public-key'),
  subscribePush: (subscription) => api.post('/notifications/push/subscribe', { subscription }),
  unsubscribePush: () => api.post('/notifications/push/unsubscribe'),
  sendPush: (data) => api.post('/notifications/push/send', data),
  broadcastPush: (data) => api.post('/notifications/push/broadcast', data),
  sendUnified: (template, data, recipient, channels) => api.post('/notifications/send-unified', { template, data, recipient, channels }),
  sendPaymentReminders: (days, channels) => api.post('/notifications/send-payment-reminders', { days_before: days, channels }),
  getSettings: () => api.get('/notifications/settings'),
  updateSettings: (settings) => api.put('/notifications/settings', { settings }),
  testNotification: (channel, recipient) => api.post('/notifications/test', { channel, recipient }),
};

// ==================== Expenses APIs ====================
export const expensesAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/expenses', () => api.get('/expenses'), { forceRefresh }),
  getOne: (id) => api.get(`/expenses/${id}`),
  create: (data) => {
    invalidateCache(['expenses', 'dashboard']);
    return api.post('/expenses', data);
  },
  update: (id, data) => {
    invalidateCache(['expenses', 'dashboard']);
    return api.put(`/expenses/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['expenses', 'dashboard']);
    return api.delete(`/expenses/${id}`);
  },
  getStats: (params, forceRefresh = false) => 
    cachedFetch('/expenses/stats', () => api.get('/expenses/stats/summary', { params }), { forceRefresh, params }),
};

// ==================== Maintenance APIs ====================
export const maintenanceAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/maintenance', () => api.get('/maintenance'), { forceRefresh }),
  getOne: (id) => api.get(`/maintenance/${id}`),
  getByVehicle: (vehicleId) => api.get(`/maintenance/vehicle/${vehicleId}`),
  create: (data) => {
    invalidateCache(['maintenance', 'dashboard']);
    return api.post('/maintenance', data);
  },
  update: (id, data) => {
    invalidateCache(['maintenance', 'dashboard']);
    return api.put(`/maintenance/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['maintenance', 'dashboard']);
    return api.delete(`/maintenance/${id}`);
  },
  getUpcoming: (days) => api.get('/maintenance/alerts/upcoming', { params: { days } }),
  getOverdue: () => api.get('/maintenance/alerts/overdue'),
  getStats: (params, forceRefresh = false) => 
    cachedFetch('/maintenance/stats', () => api.get('/maintenance/stats/summary', { params }), { forceRefresh, params }),
};

// ==================== Insurance APIs ====================
export const insuranceAPI = {
  getAll: (forceRefresh = false) => 
    cachedFetch('/insurance', () => api.get('/insurance'), { forceRefresh }),
  getOne: (id) => api.get(`/insurance/${id}`),
  getByVehicle: (vehicleId) => api.get(`/insurance/vehicle/${vehicleId}`),
  create: (data) => {
    invalidateCache(['insurance', 'dashboard']);
    return api.post('/insurance', data);
  },
  update: (id, data) => {
    invalidateCache(['insurance', 'dashboard']);
    return api.put(`/insurance/${id}`, data);
  },
  delete: (id) => {
    invalidateCache(['insurance', 'dashboard']);
    return api.delete(`/insurance/${id}`);
  },
  renew: (id, data) => {
    invalidateCache(['insurance', 'dashboard']);
    return api.post(`/insurance/${id}/renew`, data);
  },
  getExpiring: (days = 30) => api.get(`/insurance/alerts/expiring?days=${days}`),
  getStats: (forceRefresh = false) => 
    cachedFetch('/insurance/stats', () => api.get('/insurance/stats/summary'), { forceRefresh }),
};

// ==================== Licenses APIs ====================
export const licensesAPI = {
  getAll: (type = 'all', forceRefresh = false) => 
    cachedFetch(`/licenses?type=${type}`, () => api.get(`/licenses?type=${type}`), { forceRefresh }),
  getOne: (id, category) => api.get(`/licenses/${id}?category=${category}`),
  getByDriver: (driverId) => api.get(`/licenses/driver/${driverId}`),
  getByVehicle: (vehicleId) => api.get(`/licenses/vehicle/${vehicleId}`),
  create: (data) => {
    invalidateCache(['licenses', 'dashboard']);
    return api.post('/licenses', data);
  },
  update: (id, data) => {
    invalidateCache(['licenses', 'dashboard']);
    return api.put(`/licenses/${id}`, data);
  },
  delete: (id, category) => {
    invalidateCache(['licenses', 'dashboard']);
    return api.delete(`/licenses/${id}?category=${category}`);
  },
  renew: (id, data) => {
    invalidateCache(['licenses', 'dashboard']);
    return api.post(`/licenses/${id}/renew`, data);
  },
  getExpiring: (days = 30, type = 'all') => api.get(`/licenses/alerts/expiring?days=${days}&type=${type}`),
  getStats: (forceRefresh = false) => 
    cachedFetch('/licenses/stats', () => api.get('/licenses/stats/summary'), { forceRefresh }),
};

// ==================== Reports APIs ====================
export const reportsAPI = {
  getDriversReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/drivers${query ? '?' + query : ''}`);
  },
  getVehiclesReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/vehicles${query ? '?' + query : ''}`);
  },
  getPaymentsReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/payments${query ? '?' + query : ''}`);
  },
  getDebtsReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/debts${query ? '?' + query : ''}`);
  },
  getOwnershipReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/ownership${query ? '?' + query : ''}`);
  },
  getMaintenanceReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/maintenance${query ? '?' + query : ''}`);
  },
  getInsuranceReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/insurance${query ? '?' + query : ''}`);
  },
  getLicensesReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/licenses${query ? '?' + query : ''}`);
  },
  getExpensesReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/expenses${query ? '?' + query : ''}`);
  },
  getSummaryReport: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/summary${query ? '?' + query : ''}`);
  },
  getTemplates: () => cachedFetch('/reports/templates', () => api.get('/reports/templates')),
  createTemplate: (data) => {
    invalidateCache('reports/templates');
    return api.post('/reports/templates', data);
  },
  updateTemplate: (id, data) => {
    invalidateCache('reports/templates');
    return api.put(`/reports/templates/${id}`, data);
  },
  deleteTemplate: (id) => {
    invalidateCache('reports/templates');
    return api.delete(`/reports/templates/${id}`);
  },
  getScheduled: () => api.get('/reports/scheduled'),
  createScheduled: (data) => api.post('/reports/scheduled', data),
  updateScheduled: (id, data) => api.put(`/reports/scheduled/${id}`, data),
  deleteScheduled: (id) => api.delete(`/reports/scheduled/${id}`),
  runScheduled: (id) => api.post(`/reports/scheduled/${id}/run`),
  getHistory: (params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/history${query ? '?' + query : ''}`);
  },
  saveToHistory: (data) => api.post('/reports/history', data),
  exportCSV: (reportType, params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/export/csv/${reportType}${query ? '?' + query : ''}`, { responseType: 'blob' });
  },
  exportJSON: (reportType, params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/export/json/${reportType}${query ? '?' + query : ''}`, { responseType: 'blob' });
  },
  exportExcel: (reportType, params = {}) => {
    const query = buildQuery(params);
    return api.get(`/reports/export/excel/${reportType}${query ? '?' + query : ''}`, { responseType: 'blob' });
  },
  exportPDF: (reportType, params = {}) => {
    const query = buildQuery(params);
    window.open(`${api.defaults.baseURL}/reports/export/pdf/${reportType}${query ? '?' + query : ''}`, '_blank');
  },
  downloadExport: async (reportType, format, params = {}) => {
    try {
      const query = buildQuery(params);
      const response = await api.get(`/reports/export/${format}/${reportType}${query ? '?' + query : ''}`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportType}_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xls' : format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      console.error('خطأ في تحميل الملف:', error);
      throw error;
    }
  }
};

// ==================== Analytics APIs ====================
export const analyticsAPI = {
  getDashboard: (period = 'month', forceRefresh = false) => 
    cachedFetch(`/analytics/dashboard?period=${period}`, () => api.get(`/analytics/dashboard?period=${period}`), { forceRefresh }),
  
  getRevenue: (params = {}, forceRefresh = false) => {
    const query = buildQuery(params);
    return cachedFetch(`/analytics/revenue?${query}`, () => api.get(`/analytics/revenue${query ? '?' + query : ''}`), { forceRefresh, params });
  },
  
  getExpenses: (params = {}, forceRefresh = false) => {
    const query = buildQuery(params);
    return cachedFetch(`/analytics/expenses?${query}`, () => api.get(`/analytics/expenses${query ? '?' + query : ''}`), { forceRefresh, params });
  },
  
  getDrivers: (period = 'month', forceRefresh = false) => 
    cachedFetch(`/analytics/drivers?period=${period}`, () => api.get(`/analytics/drivers?period=${period}`), { forceRefresh }),
  
  getVehicles: (period = 'month', forceRefresh = false) => 
    cachedFetch(`/analytics/vehicles?period=${period}`, () => api.get(`/analytics/vehicles?period=${period}`), { forceRefresh }),
  
  getTrends: (months = 12, forceRefresh = false) => 
    cachedFetch(`/analytics/trends?months=${months}`, () => api.get(`/analytics/trends?months=${months}`), { forceRefresh }),
  
  getKPIs: (period = 'month', forceRefresh = false) => 
    cachedFetch(`/analytics/kpis?period=${period}`, () => api.get(`/analytics/kpis?period=${period}`), { forceRefresh }),
  
  getComparison: (period = 'month', forceRefresh = false) => 
    cachedFetch(`/analytics/comparison?period=${period}`, () => api.get(`/analytics/comparison?period=${period}`), { forceRefresh })
};

// ==================== Settings APIs ====================
export const settingsAPI = {
  get: (forceRefresh = false) => 
    cachedFetch('/settings', () => api.get('/settings'), { forceRefresh }),
  update: (data) => {
    invalidateCache('settings');
    return api.put('/settings', data);
  },
  getBranding: (forceRefresh = false) => 
    cachedFetch('/settings/branding', () => api.get('/settings/branding'), { forceRefresh }),
  updateBranding: (data) => {
    invalidateCache('settings');
    return api.put('/settings/branding', data);
  },
};

// ==================== Search APIs ====================
export const searchAPI = {
  // البحث الشامل
  search: (query, options = {}) => {
    const { category, limit = 20 } = options;
    const params = { q: query };
    if (category) params.category = category;
    if (limit) params.limit = limit;
    return api.get('/search', { params });
  },
  
  // اقتراحات البحث
  suggestions: (query) => api.get('/search/suggestions', { params: { q: query } }),
  
  // البحث المتقدم
  advanced: (data) => api.post('/search/advanced', data),
};

// ==================== Cache Management ====================
export const cacheAPI = {
  clear: () => apiCache.clear(),
  invalidate: (pattern) => invalidateCache(pattern),
  getStats: () => apiCache.getStats(),
};

export default api;
