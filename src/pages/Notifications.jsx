import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  fetchNotifications,
  generateNotifications
} from '../store/slices/notificationsSlice';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiBell, FiInfo, FiCheckCircle, FiCheck,
  FiTrash2, FiExternalLink, FiClock, FiAlertTriangle,
  FiXCircle, FiRefreshCw, FiVolume2, FiVolumeX, FiZap,
  FiShield, FiCreditCard, FiTool, FiFileText, FiTruck, FiUser
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import Pagination from '../components/common/Pagination';
import api from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import pushNotifications from '../services/pushNotifications';

// دالة حساب الوقت النسبي
const getRelativeTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  if (diffHour < 24) return `منذ ${diffHour} ساعة`;
  if (diffDay < 7) return `منذ ${diffDay} يوم`;
  return date.toLocaleDateString('ar-SA');
};

// تحديد الرابط حسب نوع الإشعار
const getNotificationLink = (notification) => {
  if (notification.link) return notification.link;
  
  const message = notification.message?.toLowerCase() || '';
  const title = notification.title?.toLowerCase() || '';

  if (message.includes('دفعة') || title.includes('دفعة')) return '/payments';
  if (message.includes('تأمين') || title.includes('تأمين')) return '/insurance';
  if (message.includes('رخصة') || title.includes('رخصة')) return '/licenses';
  if (message.includes('صيانة') || title.includes('صيانة')) return '/maintenance';
  if (message.includes('دين') || title.includes('دين')) return '/debts';
  if (message.includes('تمليك') || title.includes('تمليك')) return '/ownership-vehicles';
  return null;
};

const Notifications = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notifications, loading } = useSelector((state) => state.notifications);
  const { currentTheme } = useTheme();

  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterRead, setFilterRead] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);
  const [pushEnabled, setPushEnabled] = useState(pushNotifications.isSubscribed());
  const [pushSupported] = useState(pushNotifications.isSupported());

  // تكوين الفئات
  const categoryConfig = {
    insurance: { icon: FiShield, label: 'التأمين', color: 'text-purple-500', bg: 'bg-purple-50' },
    license: { icon: FiFileText, label: 'الرخص', color: 'text-indigo-500', bg: 'bg-indigo-50' },
    payment: { icon: FiCreditCard, label: 'المدفوعات', color: 'text-emerald-500', bg: 'bg-emerald-50' },
    maintenance: { icon: FiTool, label: 'الصيانة', color: 'text-amber-500', bg: 'bg-amber-50' },
    contract: { icon: FiFileText, label: 'العقود', color: 'text-cyan-500', bg: 'bg-cyan-50' },
    summary: { icon: FiBell, label: 'ملخص', color: 'text-gray-500', bg: 'bg-gray-50' },
  };

  useEffect(() => {
    dispatch(fetchNotifications());
    
    // بدء فحص الإشعارات الدوري إذا كان مفعلاً
    if (pushEnabled) {
      pushNotifications.startPolling(60000);
    }
    
    return () => {
      pushNotifications.stopPolling();
    };
  }, [dispatch, pushEnabled]);

  // إحصائيات الإشعارات
  const stats = useMemo(() => ({
    total: notifications.length,
    unread: notifications.filter(n => !n.is_read).length,
    error: notifications.filter(n => n.type === 'error').length,
    warning: notifications.filter(n => n.type === 'warning').length,
    info: notifications.filter(n => n.type === 'info').length,
    success: notifications.filter(n => n.type === 'success').length,
    // إحصائيات الفئات
    insurance: notifications.filter(n => n.category === 'insurance').length,
    license: notifications.filter(n => n.category === 'license').length,
    payment: notifications.filter(n => n.category === 'payment').length,
    maintenance: notifications.filter(n => n.category === 'maintenance').length,
    contract: notifications.filter(n => n.category === 'contract').length,
    // إحصائيات الأولوية
    highPriority: notifications.filter(n => n.priority === 2).length,
    mediumPriority: notifications.filter(n => n.priority === 1).length,
  }), [notifications]);

  // فلترة الإشعارات
  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      if (filterType !== 'all' && n.type !== filterType) return false;
      if (filterCategory !== 'all' && n.category !== filterCategory) return false;
      if (filterRead === 'unread' && n.is_read) return false;
      if (filterRead === 'read' && !n.is_read) return false;
      return true;
    });
  }, [notifications, filterType, filterCategory, filterRead]);

  const totalPages = Math.ceil(filteredNotifications.length / itemsPerPage);
  const paginatedNotifications = filteredNotifications.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getTypeConfig = useCallback((type) => {
    const configs = {
      error: { icon: FiXCircle, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-500', label: 'خطأ' },
      warning: { icon: FiAlertTriangle, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-500', label: 'تحذير' },
      info: { icon: FiInfo, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-500', label: 'معلومات' },
      success: { icon: FiCheckCircle, color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-500', label: 'نجاح' },
    };
    return configs[type] || configs.info;
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await dispatch(markNotificationAsRead(id)).unwrap();
    } catch (error) {
      toast.error('فشل تحديث الإشعار');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await dispatch(markAllNotificationsAsRead()).unwrap();
      toast.success('تم تحديد جميع الإشعارات كمقروءة');
      dispatch(fetchNotifications());
    } catch (error) {
      toast.error('فشل تحديث الإشعارات');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      toast.success('تم حذف الإشعار');
      dispatch(fetchNotifications());
    } catch (error) {
      toast.error('فشل حذف الإشعار');
    }
  };

  const handleDeleteRead = async () => {
    if (!window.confirm('هل تريد حذف جميع الإشعارات المقروءة؟')) return;
    try {
      await api.delete('/notifications/clear/read');
      toast.success('تم حذف الإشعارات المقروءة');
      dispatch(fetchNotifications());
    } catch (error) {
      toast.error('فشل حذف الإشعارات');
    }
  };

  const handleRefresh = () => {
    dispatch(fetchNotifications());
    toast.info('تم تحديث الإشعارات');
  };

  // توليد إشعارات تلقائية
  const handleGenerateNotifications = async () => {
    try {
      await dispatch(generateNotifications()).unwrap();
      toast.success('تم فحص وتوليد الإشعارات');
      dispatch(fetchNotifications());
    } catch (error) {
      toast.error('فشل توليد الإشعارات');
    }
  };

  // تفعيل/تعطيل إشعارات المتصفح
  const handleTogglePush = async () => {
    if (pushEnabled) {
      await pushNotifications.unsubscribe();
      pushNotifications.stopPolling();
      setPushEnabled(false);
      toast.info('تم تعطيل إشعارات المتصفح');
    } else {
      const success = await pushNotifications.subscribe();
      if (success) {
        pushNotifications.startPolling(60000);
        setPushEnabled(true);
        toast.success('تم تفعيل إشعارات المتصفح');
        // إرسال إشعار اختباري
        pushNotifications.showNotification('🔔 تم تفعيل الإشعارات', {
          body: 'ستصلك الإشعارات المهمة حتى عند إغلاق التطبيق'
        });
      } else {
        toast.error('فشل تفعيل الإشعارات - تأكد من منح الإذن');
      }
    }
  };

  const handleNavigate = (notification) => {
    const link = getNotificationLink(notification);
    if (link) {
      if (!notification.is_read) handleMarkAsRead(notification.id);
      navigate(link);
    }
  };

  return (
    <div className="space-y-6">
      {/* العنوان */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <FiBell className="text-primary-600" />
            الإشعارات
          </h1>
          <p className="text-gray-600 mt-1">
            {stats.unread > 0 ? `لديك ${stats.unread} إشعار غير مقروء` : 'لا توجد إشعارات جديدة'}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {/* زر إشعارات المتصفح */}
          {pushSupported && (
            <button 
              onClick={handleTogglePush} 
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                pushEnabled 
                  ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title={pushEnabled ? 'إشعارات المتصفح مفعلة' : 'تفعيل إشعارات المتصفح'}
            >
              {pushEnabled ? <FiVolume2 /> : <FiVolumeX />}
              {pushEnabled ? 'مفعل' : 'تفعيل'}
            </button>
          )}
          
          {/* زر توليد الإشعارات */}
          <button 
            onClick={handleGenerateNotifications} 
            className="btn-secondary flex items-center gap-2"
            title="فحص وتوليد إشعارات جديدة"
          >
            <FiZap /> فحص
          </button>
          
          <button onClick={handleRefresh} className="btn-secondary flex items-center gap-2">
            <FiRefreshCw className={loading ? 'animate-spin' : ''} /> تحديث
          </button>
          {stats.unread > 0 && (
            <button onClick={handleMarkAllAsRead} className="btn-primary flex items-center gap-2">
              <FiCheck /> تحديد الكل كمقروء
            </button>
          )}
        </div>
      </div>

      {/* إحصائيات سريعة */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className={`card text-center cursor-pointer hover:shadow-lg transition-shadow ${filterType === 'all' && filterRead === 'all' && filterCategory === 'all' ? 'ring-2 ring-primary-500' : ''}`}
          onClick={() => { setFilterType('all'); setFilterRead('all'); setFilterCategory('all'); }}
        >
          <FiBell className="text-3xl text-blue-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">الكل</p>
          <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className={`card text-center cursor-pointer hover:shadow-lg transition-shadow ${filterRead === 'unread' ? 'ring-2 ring-primary-500' : ''}`}
          onClick={() => setFilterRead(filterRead === 'unread' ? 'all' : 'unread')}
        >
          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-2">
            <span className="text-primary-600 font-bold">{stats.unread}</span>
          </div>
          <p className="text-sm text-gray-600">غير مقروء</p>
          <p className="text-2xl font-bold text-primary-600">{stats.unread}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className={`card text-center cursor-pointer hover:shadow-lg transition-shadow ${filterType === 'error' ? 'ring-2 ring-red-500' : ''}`}
          onClick={() => setFilterType(filterType === 'error' ? 'all' : 'error')}
        >
          <FiXCircle className="text-3xl text-red-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">عاجل</p>
          <p className="text-2xl font-bold text-red-600">{stats.error}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className={`card text-center cursor-pointer hover:shadow-lg transition-shadow ${filterType === 'warning' ? 'ring-2 ring-orange-500' : ''}`}
          onClick={() => setFilterType(filterType === 'warning' ? 'all' : 'warning')}
        >
          <FiAlertTriangle className="text-3xl text-orange-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">تحذيرات</p>
          <p className="text-2xl font-bold text-orange-600">{stats.warning}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className={`card text-center cursor-pointer hover:shadow-lg transition-shadow ${filterType === 'info' ? 'ring-2 ring-blue-500' : ''}`}
          onClick={() => setFilterType(filterType === 'info' ? 'all' : 'info')}
        >
          <FiInfo className="text-3xl text-blue-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">معلومات</p>
          <p className="text-2xl font-bold text-blue-600">{stats.info}</p>
        </motion.div>
      </div>

      {/* فلاتر الفئات */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(categoryConfig).map(([key, config]) => {
          const Icon = config.icon;
          const count = stats[key] || 0;
          return (
            <button
              key={key}
              onClick={() => setFilterCategory(filterCategory === key ? 'all' : key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                filterCategory === key 
                  ? `${config.bg} ${config.color} ring-2 ring-current` 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{config.label}</span>
              {count > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  filterCategory === key ? 'bg-white/50' : 'bg-gray-200'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* شريط الفلاتر */}
      <div className="card">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <div className="flex gap-2 flex-wrap">
            <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }} className="input-field w-40">
              <option value="all">جميع الأنواع</option>
              <option value="error">🔴 عاجل</option>
              <option value="warning">🟠 تحذيرات</option>
              <option value="info">🔵 معلومات</option>
              <option value="success">🟢 نجاح</option>
            </select>

            <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }} className="input-field w-40">
              <option value="all">جميع الفئات</option>
              <option value="insurance">🛡️ التأمين</option>
              <option value="license">📄 الرخص</option>
              <option value="payment">💳 المدفوعات</option>
              <option value="maintenance">🔧 الصيانة</option>
              <option value="contract">📋 العقود</option>
            </select>

            <select value={filterRead} onChange={(e) => { setFilterRead(e.target.value); setCurrentPage(1); }} className="input-field w-40">
              <option value="all">الكل</option>
              <option value="unread">غير مقروء</option>
              <option value="read">مقروء</option>
            </select>
          </div>

          <div className="flex-1"></div>

          {notifications.filter(n => n.is_read).length > 0 && (
            <button onClick={handleDeleteRead} className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-2">
              <FiTrash2 /> حذف المقروءة
            </button>
          )}
        </div>

        {/* قائمة الإشعارات */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">جاري التحميل...</p>
          </div>
        ) : paginatedNotifications.length === 0 ? (
          <div className="text-center py-12">
            <FiBell className="text-6xl text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">لا توجد إشعارات</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {paginatedNotifications.map((notification, index) => {
                const config = getTypeConfig(notification.type);
                const Icon = config.icon;
                const link = getNotificationLink(notification);
                const catConfig = categoryConfig[notification.category] || { icon: FiBell, label: '', color: 'text-gray-500', bg: 'bg-gray-50' };
                const CategoryIcon = catConfig.icon;

                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.03 }}
                    className={`p-4 rounded-xl border-r-4 ${config.border} ${!notification.is_read ? config.bg : 'bg-gray-50'} hover:shadow-md transition-all`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`flex-shrink-0 w-12 h-12 rounded-full ${config.bg} flex items-center justify-center relative`}>
                        <Icon className={`text-2xl ${config.color}`} />
                        {notification.category && (
                          <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${catConfig.bg} flex items-center justify-center border-2 border-white`}>
                            <CategoryIcon className={`w-3 h-3 ${catConfig.color}`} />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className={`text-lg font-bold ${!notification.is_read ? 'text-gray-900' : 'text-gray-600'}`}>
                            {notification.title}
                          </h3>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {notification.category && (
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${catConfig.bg} ${catConfig.color}`}>
                                {catConfig.label}
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.color}`}>
                              {config.label}
                            </span>
                            {notification.priority === 2 && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">
                                عاجل
                              </span>
                            )}
                            {!notification.is_read && (
                              <span className="w-3 h-3 bg-primary-500 rounded-full animate-pulse"></span>
                            )}
                          </div>
                        </div>

                        <p className={`mb-2 ${!notification.is_read ? 'text-gray-700' : 'text-gray-500'}`}>
                          {notification.message}
                        </p>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-400">
                            <FiClock className="w-4 h-4" />
                            <span>{getRelativeTime(notification.created_at)}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            {link && (
                              <button onClick={() => handleNavigate(notification)} className="text-sm text-primary-600 hover:bg-primary-50 px-2 py-1 rounded flex items-center gap-1">
                                <FiExternalLink className="w-4 h-4" /> عرض
                              </button>
                            )}
                            {!notification.is_read && (
                              <button onClick={() => handleMarkAsRead(notification.id)} className="text-sm text-green-600 hover:bg-green-50 px-2 py-1 rounded flex items-center gap-1">
                                <FiCheck className="w-4 h-4" /> مقروء
                              </button>
                            )}
                            <button onClick={() => handleDelete(notification.id)} className="text-sm text-red-500 hover:bg-red-50 px-2 py-1 rounded">
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-6">
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} itemsPerPage={itemsPerPage} totalItems={filteredNotifications.length} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
