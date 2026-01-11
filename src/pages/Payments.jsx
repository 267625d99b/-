import { useState, useMemo, useEffect, useCallback, memo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchPayments, createPayment, modifyPayment, removePayment, markPaymentAsPaid, setPaymentFilterStatus, setPaymentFilterPlan } from '../store/slices/paymentsSlice';
import { fetchDrivers } from '../store/slices/driversSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiDollarSign, FiCalendar, FiCheckCircle, FiAlertCircle, FiClock, FiDownload, FiPrinter, FiSearch, FiFilter, FiUsers, FiTrendingUp, FiGrid, FiList, FiEye, FiEdit2, FiBarChart2, FiX, FiTruck, FiRefreshCw, FiTrash2, FiBell, FiRepeat } from 'react-icons/fi';
import { toast } from 'react-toastify';
import PaymentModal from '../components/Payments/PaymentModal';
import MarkAsPaidModal from '../components/Payments/MarkAsPaidModal';
import PaymentDetailsModal from '../components/Payments/PaymentDetailsModal';
import PaymentReceipt from '../components/Payments/PaymentReceipt';
import PaymentAlerts from '../components/Payments/PaymentAlerts';
import PaymentCalendar from '../components/Payments/PaymentCalendar';
import PaymentCharts from '../components/Payments/PaymentCharts';
import GeneratePaymentsModal from '../components/Payments/GeneratePaymentsModal';
import PaymentReminders from '../components/Payments/PaymentReminders';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import { TableSkeleton, StatsSkeleton } from '../components/common/SkeletonLoader';
import VirtualList from '../components/common/VirtualList';
import { exportToCSV, exportToExcel, printData } from '../utils/exportUtils';
import { useTheme } from '../contexts/ThemeContext';

// مكون صف الجدول المحسّن للأداء
const PaymentRow = memo(({ payment, index, currentPage, itemsPerPage, selectedPayments, onSelect, onViewDetails, onEdit, onPrintReceipt, onMarkAsPaid, onDelete, getStatusColor, getStatusText, getPlanText }) => {
  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`hover:bg-gray-50 transition-colors ${
        selectedPayments.includes(payment.id) ? 'bg-primary-50' : ''
      }`}
    >
      <td className="px-4 py-4 text-center">
        <input
          type="checkbox"
          checked={selectedPayments.includes(payment.id)}
          onChange={() => onSelect(payment.id)}
          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
        />
      </td>
      <td className="px-4 py-4 text-sm text-gray-500">
        {(currentPage - 1) * itemsPerPage + index + 1}
      </td>
      <td className="px-4 py-4">
        <div className="group relative">
          <p className="text-sm font-medium text-gray-800 cursor-pointer hover:text-blue-600">{payment.driver_name}</p>
          {payment.driver_phone && (
            <p className="text-xs text-gray-500">{payment.driver_phone}</p>
          )}
          {/* Tooltip ملخص السائق */}
          <div className="absolute z-50 invisible group-hover:visible bg-gray-900 text-white text-xs rounded-lg p-3 w-64 right-0 top-full mt-1 shadow-lg">
            <div className="font-bold mb-2 border-b border-gray-700 pb-1">{payment.driver_name}</div>
            <div className="space-y-1">
              <p>📱 {payment.driver_phone || 'لا يوجد هاتف'}</p>
              <p>🚗 {payment.vehicle_plate || 'لا توجد مركبة'}</p>
              <p>📋 الخطة: {getPlanText(payment.plan)}</p>
              <p>💰 المبلغ: {parseFloat(payment.amount || 0).toLocaleString()} ر.س</p>
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        {payment.vehicle_plate ? (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs">
            <FiTruck className="w-3 h-3" />
            {payment.vehicle_plate}
          </span>
        ) : '-'}
      </td>
      <td className="px-4 py-4 text-sm text-gray-800 font-bold">
        {parseFloat(payment.amount || 0).toLocaleString()} ر.س
      </td>
      <td className="px-4 py-4">
        <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
          payment.plan === 'daily' ? 'bg-purple-100 text-purple-700' :
          payment.plan === 'weekly' ? 'bg-blue-100 text-blue-700' :
          payment.plan === 'monthly' ? 'bg-green-100 text-green-700' :
          'bg-orange-100 text-orange-700'
        }`}>
          {getPlanText(payment.plan)}
        </span>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <FiCalendar className="text-gray-400" />
          {payment.due_date}
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        {payment.paid_date ? (
          <div className="flex items-center gap-1 text-green-600">
            <FiCheckCircle />
            {payment.paid_date}
          </div>
        ) : '-'}
      </td>
      <td className="px-4 py-4">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
          {getStatusText(payment.status)}
        </span>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onViewDetails(payment)}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
            title="عرض التفاصيل"
          >
            <FiEye />
          </button>
          <button
            onClick={() => onEdit(payment)}
            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded"
            title="تعديل"
          >
            <FiEdit2 />
          </button>
          {(payment.status === 'paid' || payment.status === 'completed') && (
            <button
              onClick={() => onPrintReceipt(payment)}
              className="p-1.5 text-purple-600 hover:bg-purple-50 rounded"
              title="طباعة إيصال"
            >
              <FiPrinter />
            </button>
          )}
          {payment.status !== 'paid' && payment.status !== 'completed' && (
            <button
              onClick={() => onMarkAsPaid(payment)}
              className="p-1.5 text-green-600 hover:bg-green-50 rounded"
              title="تحديد كمدفوع"
            >
              <FiCheckCircle />
            </button>
          )}
          <button
            onClick={() => onDelete(payment)}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
            title="حذف"
          >
            <FiTrash2 />
          </button>
        </div>
      </td>
    </motion.tr>
  );
});

PaymentRow.displayName = 'PaymentRow';

const Payments = () => {
  const dispatch = useDispatch();
  const { payments: rawPayments, filterStatus, filterPlan, loading } = useSelector((state) => state.payments);
  const { drivers: rawDrivers } = useSelector((state) => state.drivers);
  
  // التأكد من أن البيانات arrays لتجنب أخطاء .map
  const payments = Array.isArray(rawPayments) ? rawPayments : [];
  const drivers = Array.isArray(rawDrivers) ? rawDrivers : [];
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};

  // حالات التحميل
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // تحميل البيانات
  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchPayments()).unwrap(),
        dispatch(fetchDrivers()).unwrap(),
      ]);
    } catch (error) {
      console.error('خطأ في تحميل البيانات:', error);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaidModalOpen, setIsPaidModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isBulkConfirmOpen, setIsBulkConfirmOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('table'); // table, calendar, charts
  const [selectedPayments, setSelectedPayments] = useState([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showAlerts, setShowAlerts] = useState(true);
  const [dateFilter, setDateFilter] = useState('all'); // all, today, week, month
  const [sortBy, setSortBy] = useState('due_date'); // due_date, amount, driver_name
  const [sortOrder, setSortOrder] = useState('asc');
  const [filterDriver, setFilterDriver] = useState('all'); // فلتر السائق
  const [filterAmountRange, setFilterAmountRange] = useState('all'); // فلتر نطاق المبلغ
  const [filterPaymentMethod, setFilterPaymentMethod] = useState('all'); // فلتر طريقة الدفع
  const [dateFrom, setDateFrom] = useState(''); // فلتر التاريخ من
  const [dateTo, setDateTo] = useState(''); // فلتر التاريخ إلى
  const [groupByDriver, setGroupByDriver] = useState(false); // تجميع حسب السائق

  // قائمة السائقين الفريدة من المدفوعات
  const uniqueDrivers = useMemo(() => {
    const driverIds = [...new Set(payments.map(p => p.driver_id).filter(Boolean))];
    return drivers.filter(d => driverIds.includes(d.id)).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [payments, drivers]);

  const filteredPayments = useMemo(() => {
    let filtered = payments.filter(payment => {
      // فلتر البحث
      const matchesSearch = searchQuery === '' || 
        (payment.driver_name && payment.driver_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (payment.driver_phone && payment.driver_phone.includes(searchQuery)) ||
        (payment.id && payment.id.toString().includes(searchQuery));
      
      // فلتر الحالة
      const matchesStatus = filterStatus === 'all' || payment.status === filterStatus;
      
      // فلتر الخطة
      const matchesPlan = filterPlan === 'all' || payment.plan === filterPlan;
      
      // فلتر السائق
      const matchesDriver = filterDriver === 'all' || String(payment.driver_id) === String(filterDriver);
      
      // فلتر نطاق المبلغ
      let matchesAmount = true;
      const amount = parseFloat(payment.amount || 0);
      if (filterAmountRange !== 'all') {
        if (filterAmountRange === 'less500') matchesAmount = amount < 500;
        else if (filterAmountRange === '500to1000') matchesAmount = amount >= 500 && amount < 1000;
        else if (filterAmountRange === '1000to5000') matchesAmount = amount >= 1000 && amount < 5000;
        else if (filterAmountRange === 'more5000') matchesAmount = amount >= 5000;
      }
      
      // فلتر طريقة الدفع
      const matchesPaymentMethod = filterPaymentMethod === 'all' || payment.payment_method === filterPaymentMethod;
      
      // فلتر التاريخ
      let matchesDate = true;
      if (dateFilter !== 'all' && payment.due_date) {
        const dueDate = new Date(payment.due_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (dateFilter === 'today') {
          matchesDate = dueDate.toDateString() === today.toDateString();
        } else if (dateFilter === 'week') {
          const weekFromNow = new Date(today);
          weekFromNow.setDate(today.getDate() + 7);
          matchesDate = dueDate >= today && dueDate <= weekFromNow;
        } else if (dateFilter === 'month') {
          const monthFromNow = new Date(today);
          monthFromNow.setMonth(today.getMonth() + 1);
          matchesDate = dueDate >= today && dueDate <= monthFromNow;
        }
      }

      // فلتر نطاق التاريخ (من - إلى)
      let matchesDateRange = true;
      if (dateFrom || dateTo) {
        const dueDate = payment.due_date ? new Date(payment.due_date) : null;
        if (dueDate) {
          if (dateFrom && new Date(dateFrom) > dueDate) matchesDateRange = false;
          if (dateTo && new Date(dateTo) < dueDate) matchesDateRange = false;
        }
      }
      
      return matchesSearch && matchesStatus && matchesPlan && matchesDriver && matchesAmount && matchesPaymentMethod && matchesDate && matchesDateRange;
    });

    // الفرز
    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (sortBy === 'due_date' || sortBy === 'paid_date') {
        aValue = new Date(aValue || '9999-12-31');
        bValue = new Date(bValue || '9999-12-31');
      } else if (sortBy === 'amount') {
        aValue = parseFloat(aValue || 0);
        bValue = parseFloat(bValue || 0);
      } else if (typeof aValue === 'string') {
        aValue = (aValue || '').toLowerCase();
        bValue = (bValue || '').toLowerCase();
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [payments, filterStatus, filterPlan, filterDriver, filterAmountRange, filterPaymentMethod, searchQuery, dateFilter, dateFrom, dateTo, sortBy, sortOrder]);

  // حساب مجاميع الجدول
  const tableTotals = useMemo(() => {
    return {
      totalAmount: filteredPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      paidAmount: filteredPayments.filter(p => p.status === 'paid' || p.status === 'completed').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      pendingAmount: filteredPayments.filter(p => p.status === 'pending').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      overdueAmount: filteredPayments.filter(p => p.status === 'overdue').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      count: filteredPayments.length,
      paidCount: filteredPayments.filter(p => p.status === 'paid' || p.status === 'completed').length,
      pendingCount: filteredPayments.filter(p => p.status === 'pending').length,
      overdueCount: filteredPayments.filter((p) => p.status === 'overdue').length,
    };
  }, [filteredPayments]);

  // معادلات Excel المتقدمة
  const excelFormulas = useMemo(() => {
    const amounts = filteredPayments.map(p => parseFloat(p.amount || 0));
    const paidAmounts = filteredPayments.filter(p => p.status === 'paid' || p.status === 'completed').map(p => parseFloat(p.amount || 0));
    const pendingAmounts = filteredPayments.filter(p => p.status === 'pending' || p.status === 'overdue').map(p => parseFloat(p.amount || 0));
    
    // حساب المعادلات
    const sum = amounts.reduce((a, b) => a + b, 0);
    const count = amounts.length;
    const average = count > 0 ? sum / count : 0;
    const max = amounts.length > 0 ? Math.max(...amounts) : 0;
    const min = amounts.length > 0 ? Math.min(...amounts) : 0;
    const sumPaid = paidAmounts.reduce((a, b) => a + b, 0);
    const sumPending = pendingAmounts.reduce((a, b) => a + b, 0);
    const collectionRate = sum > 0 ? (sumPaid / sum) * 100 : 0;
    
    // حساب الانحراف المعياري
    const variance = count > 0 ? amounts.reduce((acc, val) => acc + Math.pow(val - average, 2), 0) / count : 0;
    const stdDev = Math.sqrt(variance);
    
    // حساب الوسيط
    const sortedAmounts = [...amounts].sort((a, b) => a - b);
    const median = count > 0 ? (count % 2 === 0 
      ? (sortedAmounts[count/2 - 1] + sortedAmounts[count/2]) / 2 
      : sortedAmounts[Math.floor(count/2)]) : 0;
    
    // أعلى 5 مبالغ
    const top5 = [...amounts].sort((a, b) => b - a).slice(0, 5);
    
    // عدد السائقين الفريدين
    const uniqueDriversCount = new Set(filteredPayments.map(p => p.driver_id)).size;
    
    // متوسط المبلغ لكل سائق
    const avgPerDriver = uniqueDriversCount > 0 ? sum / uniqueDriversCount : 0;

    return {
      SUM: sum,
      COUNT: count,
      AVERAGE: average,
      MAX: max,
      MIN: min,
      MEDIAN: median,
      STDEV: stdDev,
      SUMPAID: sumPaid,
      SUMPENDING: sumPending,
      COLLECTIONRATE: collectionRate,
      TOP5: top5,
      UNIQUEDRIVERS: uniqueDriversCount,
      AVGPERDRIVER: avgPerDriver,
    };
  }, [filteredPayments]);

  // تجميع المدفوعات حسب السائق
  const groupedByDriver = useMemo(() => {
    if (!groupByDriver) return null;
    
    const groups = {};
    filteredPayments.forEach(payment => {
      const driverId = payment.driver_id || 'unknown';
      if (!groups[driverId]) {
        groups[driverId] = {
          driver_name: payment.driver_name || 'غير معروف',
          driver_phone: payment.driver_phone,
          payments: [],
          totalAmount: 0,
          paidAmount: 0,
          pendingAmount: 0,
        };
      }
      groups[driverId].payments.push(payment);
      groups[driverId].totalAmount += parseFloat(payment.amount || 0);
      if (payment.status === 'paid' || payment.status === 'completed') {
        groups[driverId].paidAmount += parseFloat(payment.amount || 0);
      } else {
        groups[driverId].pendingAmount += parseFloat(payment.amount || 0);
      }
    });
    
    return Object.values(groups).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredPayments, groupByDriver]);

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // حساب الإحصائيات الشاملة
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const weekLater = new Date(today);
    weekLater.setDate(weekLater.getDate() + 7);

    // المدفوعات المستحقة اليوم
    const dueToday = payments.filter((p) => {
      if (p.status === 'paid' || p.status === 'completed') return false;
      if (!p.due_date) return false;
      const dueDate = new Date(p.due_date);
      dueDate.setHours(0, 0, 0, 0);
      return dueDate.getTime() === today.getTime();
    });

    // المدفوعات المستحقة هذا الأسبوع
    const dueThisWeek = payments.filter((p) => {
      if (p.status === 'paid' || p.status === 'completed') return false;
      if (!p.due_date) return false;
      const dueDate = new Date(p.due_date);
      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate <= weekLater;
    });

    const allPayments = {
      total: payments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      paid: payments.filter(p => p.status === 'paid' || p.status === 'completed').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      pending: payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      overdue: payments.filter(p => p.status === 'overdue').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      count: payments.length,
      paidCount: payments.filter(p => p.status === 'paid' || p.status === 'completed').length,
      pendingCount: payments.filter(p => p.status === 'pending').length,
      overdueCount: payments.filter(p => p.status === 'overdue').length,
      dueTodayCount: dueToday.length,
      dueTodayAmount: dueToday.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      dueThisWeekCount: dueThisWeek.length,
      dueThisWeekAmount: dueThisWeek.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    };

    // إحصائيات حسب الخطة
    const byPlan = {
      daily: {
        total: payments.filter(p => p.plan === 'daily').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        count: payments.filter(p => p.plan === 'daily').length,
        paid: payments.filter(p => p.plan === 'daily' && (p.status === 'paid' || p.status === 'completed')).length,
      },
      weekly: {
        total: payments.filter(p => p.plan === 'weekly').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        count: payments.filter(p => p.plan === 'weekly').length,
        paid: payments.filter(p => p.plan === 'weekly' && (p.status === 'paid' || p.status === 'completed')).length,
      },
      monthly: {
        total: payments.filter(p => p.plan === 'monthly').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        count: payments.filter(p => p.plan === 'monthly').length,
        paid: payments.filter(p => p.plan === 'monthly' && (p.status === 'paid' || p.status === 'completed')).length,
      },
      yearly: {
        total: payments.filter(p => p.plan === 'yearly').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        count: payments.filter(p => p.plan === 'yearly').length,
        paid: payments.filter(p => p.plan === 'yearly' && (p.status === 'paid' || p.status === 'completed')).length,
      },
    };

    return { ...allPayments, byPlan };
  }, [payments]);

  // التحقق من وجود فلاتر نشطة
  const hasActiveFilters = filterStatus !== 'all' || filterPlan !== 'all' || filterDriver !== 'all' || 
                          filterAmountRange !== 'all' || filterPaymentMethod !== 'all' || dateFilter !== 'all' || 
                          dateFrom !== '' || dateTo !== '' || searchQuery !== '';

  // مسح جميع الفلاتر
  const clearAllFilters = () => {
    dispatch(setPaymentFilterStatus('all'));
    dispatch(setPaymentFilterPlan('all'));
    setFilterDriver('all');
    setFilterAmountRange('all');
    setFilterPaymentMethod('all');
    setDateFilter('all');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
    setGroupByDriver(false);
  };

  // الحصول على نص طريقة الدفع
  const getPaymentMethodText = (method) => {
    switch (method) {
      case 'cash': return 'نقدي';
      case 'transfer': return 'تحويل';
      case 'check': return 'شيك';
      case 'card': return 'بطاقة';
      default: return method || '-';
    }
  };

  // دالة الترتيب بالنقر على رأس العمود
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  // أيقونة الترتيب
  const SortIcon = ({ column }) => {
    if (sortBy !== column) return <span className="text-gray-300 mr-1">↕</span>;
    return sortOrder === 'asc' ? <span className="text-blue-600 mr-1">↑</span> : <span className="text-blue-600 mr-1">↓</span>;
  };

  const getStatusColor = useCallback((status) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-700';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'overdue': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  }, []);

  const getStatusText = useCallback((status) => {
    switch (status) {
      case 'paid': return 'مدفوع';
      case 'pending': return 'معلق';
      case 'overdue': return 'متأخر';
      default: return status;
    }
  }, []);

  const getPlanText = useCallback((plan) => {
    switch (plan) {
      case 'daily': return 'يومي';
      case 'weekly': return 'أسبوعي';
      case 'monthly': return 'شهري';
      case 'yearly': return 'سنوي';
      default: return plan;
    }
  }, []);

  const handleAddPayment = useCallback(() => {
    setSelectedPayment(null);
    setIsModalOpen(true);
  }, []);

  const handleEditPayment = useCallback((payment) => {
    setSelectedPayment(payment);
    setIsModalOpen(true);
  }, []);

  const handleViewDetails = useCallback((payment) => {
    setSelectedPayment(payment);
    setIsDetailsModalOpen(true);
  }, []);

  const handlePrintReceipt = useCallback((payment) => {
    setSelectedPayment(payment);
    setIsReceiptOpen(true);
  }, []);

  // فتح modal تأكيد الحذف
  const openDeleteModal = useCallback((payment) => {
    setPaymentToDelete(payment);
    setIsDeleteModalOpen(true);
  }, []);

  // تنفيذ الحذف
  const handleDeletePayment = useCallback(async () => {
    if (!paymentToDelete) return;
    setActionLoading(true);
    try {
      await dispatch(removePayment(paymentToDelete.id)).unwrap();
      toast.success('تم حذف الدفع بنجاح');
      setIsDeleteModalOpen(false);
      setPaymentToDelete(null);
      dispatch(fetchPayments());
    } catch (error) {
      toast.error('حدث خطأ أثناء حذف الدفع');
    } finally {
      setActionLoading(false);
    }
  }, [dispatch, paymentToDelete]);

  const handleSavePayment = useCallback(async (paymentData) => {
    setActionLoading(true);
    try {
      if (selectedPayment) {
        await dispatch(modifyPayment({ id: selectedPayment.id, data: paymentData })).unwrap();
        toast.success('تم تحديث بيانات الدفع');
      } else {
        await dispatch(createPayment(paymentData)).unwrap();
        toast.success('تم إضافة الدفع بنجاح');
      }
      setIsModalOpen(false);
      dispatch(fetchPayments());
    } catch (error) {
      toast.error('حدث خطأ أثناء حفظ الدفع');
    } finally {
      setActionLoading(false);
    }
  }, [dispatch, selectedPayment]);

  const handleMarkAsPaid = useCallback((payment) => {
    setSelectedPayment(payment);
    setIsPaidModalOpen(true);
  }, []);

  // فتح modal تأكيد التحديث الجماعي
  const openBulkConfirmModal = useCallback(() => {
    if (selectedPayments.length === 0) {
      toast.warning('الرجاء اختيار مدفوعات أولاً');
      return;
    }
    setIsBulkConfirmOpen(true);
  }, [selectedPayments.length]);

  // تنفيذ التحديث الجماعي
  const handleBulkMarkAsPaid = useCallback(async () => {
    setActionLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      for (const id of selectedPayments) {
        await dispatch(markPaymentAsPaid({ id, data: { paid_date: today, payment_method: 'cash' } })).unwrap();
      }
      toast.success(`تم تحديد ${selectedPayments.length} مدفوعات كمدفوعة`);
      setSelectedPayments([]);
      setIsBulkConfirmOpen(false);
      dispatch(fetchPayments());
    } catch (error) {
      toast.error('حدث خطأ أثناء تحديث المدفوعات');
    } finally {
      setActionLoading(false);
    }
  }, [dispatch, selectedPayments]);

  const handleSelectPayment = useCallback((id) => {
    setSelectedPayments(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedPayments.length === paginatedPayments.length) {
      setSelectedPayments([]);
    } else {
      setSelectedPayments(paginatedPayments.map(p => p.id));
    }
  }, [selectedPayments.length, paginatedPayments]);

  const handleExportCSV = useCallback(() => {
    const exportData = filteredPayments.map(p => ({
      'السائق': p.driver_name,
      'المبلغ': p.amount,
      'الخطة': getPlanText(p.plan),
      'الحالة': getStatusText(p.status),
      'تاريخ الاستحقاق': p.due_date,
      'تاريخ الدفع': p.paid_date || '-',
      'طريقة الدفع': p.payment_method || '-',
      'ملاحظات': p.notes || '-'
    }));
    exportToCSV(exportData, 'payments');
    toast.success('تم تصدير البيانات بنجاح');
  }, [filteredPayments, getPlanText, getStatusText]);

  const handleExportExcel = useCallback(() => {
    const exportData = filteredPayments.map(p => ({
      'رقم الدفعة': p.id,
      'السائق': p.driver_name,
      'الهاتف': p.driver_phone || '-',
      'المبلغ': parseFloat(p.amount || 0),
      'الخطة': getPlanText(p.plan),
      'الحالة': getStatusText(p.status),
      'تاريخ الاستحقاق': p.due_date,
      'تاريخ الدفع': p.paid_date || '-',
      'طريقة الدفع': p.payment_method || '-',
      'ملاحظات': p.notes || '-'
    }));
    exportToExcel(exportData, 'قائمة_المدفوعات');
    toast.success('تم تصدير البيانات إلى Excel بنجاح');
  }, [filteredPayments, getPlanText, getStatusText]);

  const handlePrint = useCallback(() => {
    const dataForPrint = filteredPayments.map(p => ({
      'السائق': p.driver_name,
      'المبلغ': `${p.amount} ر.س`,
      'الخطة': getPlanText(p.plan),
      'الحالة': getStatusText(p.status),
      'الاستحقاق': p.due_date
    }));
    printData(dataForPrint, 'قائمة المدفوعات');
  }, [filteredPayments, getPlanText, getStatusText]);

  // عرض Skeleton أثناء التحميل الأولي
  if (initialLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 w-32 bg-gray-200 rounded"></div>
          </div>
        </div>
        <StatsSkeleton count={6} />
        <TableSkeleton rows={10} columns={8} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold" style={{ color: colors.textPrimary || 'var(--text-primary)' }}>إدارة المدفوعات</h1>
          <p className="mt-1" style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>إجمالي المدفوعات: {filteredPayments.length}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {/* زر التحديث */}
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2"
          >
            <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'جاري التحديث...' : 'تحديث'}
          </button>
          {/* أزرار تبديل العرض */}
          <div className="flex border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-2 flex items-center gap-1 ${viewMode === 'table' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <FiList /> جدول
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-2 flex items-center gap-1 ${viewMode === 'calendar' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <FiCalendar /> تقويم
            </button>
            <button
              onClick={() => setViewMode('charts')}
              className={`px-3 py-2 flex items-center gap-1 ${viewMode === 'charts' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <FiBarChart2 /> رسوم بيانية
            </button>
          </div>
          <button onClick={handleExportExcel} className="btn-secondary flex items-center gap-2 bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100">
            <FiDownload /> Excel
          </button>
          <button onClick={handleExportCSV} className="btn-secondary flex items-center gap-2">
            <FiDownload /> CSV
          </button>
          <button onClick={handlePrint} className="btn-secondary flex items-center gap-2">
            <FiPrinter />
          </button>
          <button 
            onClick={() => setIsRemindersModalOpen(true)} 
            className="btn-secondary flex items-center gap-2 bg-orange-50 text-orange-700 border-orange-300 hover:bg-orange-100"
          >
            <FiBell /> التذكيرات
          </button>
          <button 
            onClick={() => setIsGenerateModalOpen(true)} 
            className="btn-secondary flex items-center gap-2 bg-purple-50 text-purple-700 border-purple-300 hover:bg-purple-100"
          >
            <FiRepeat /> توليد دفعات
          </button>
          <button onClick={handleAddPayment} className="btn-primary flex items-center gap-2">
            <FiPlus /> إضافة دفعة
          </button>
        </div>
      </div>

      {/* تنبيهات المدفوعات */}
      {showAlerts && (
        <PaymentAlerts 
          payments={payments} 
          onClose={() => setShowAlerts(false)}
          onPaymentClick={handleViewDetails}
        />
      )}

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-blue-100 text-sm mb-1">إجمالي المدفوعات</p>
              <p className="text-3xl font-bold">{stats.total.toLocaleString()} ر.س</p>
            </div>
            <FiDollarSign className="text-4xl text-blue-200" />
          </div>
          <div className="text-sm text-blue-100">
            <FiUsers className="inline ml-1" /> {stats.count} دفعة
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card bg-gradient-to-br from-green-500 to-green-600 text-white"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-green-100 text-sm mb-1">المدفوع</p>
              <p className="text-3xl font-bold">{stats.paid.toLocaleString()} ر.س</p>
            </div>
            <FiCheckCircle className="text-4xl text-green-200" />
          </div>
          <div className="text-sm text-green-100">
            {stats.paidCount} مدفوعة ({((stats.paidCount / stats.count) * 100 || 0).toFixed(0)}%)
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-yellow-100 text-sm mb-1">المعلق</p>
              <p className="text-3xl font-bold">{stats.pending.toLocaleString()} ر.س</p>
            </div>
            <FiClock className="text-4xl text-yellow-200" />
          </div>
          <div className="text-sm text-yellow-100">
            {stats.pendingCount} معلقة
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onClick={() => {
            dispatch(setPaymentFilterStatus('overdue'));
            setDateFilter('all');
          }}
          className="card bg-gradient-to-br from-red-500 to-red-600 text-white cursor-pointer hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-red-100 text-sm mb-1">المتأخر</p>
              <p className="text-3xl font-bold">{stats.overdue.toLocaleString()} ر.س</p>
            </div>
            <FiAlertCircle className="text-4xl text-red-200" />
          </div>
          <div className="text-sm text-red-100">
            {stats.overdueCount} متأخرة - يحتاج متابعة!
          </div>
        </motion.div>

        {/* بطاقة المستحقة اليوم */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          onClick={() => {
            setDateFilter('today');
            dispatch(setPaymentFilterStatus('all'));
          }}
          className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white cursor-pointer hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-purple-100 text-sm mb-1">مستحقة اليوم</p>
              <p className="text-3xl font-bold">{stats.dueTodayAmount.toLocaleString()} ر.س</p>
            </div>
            <FiCalendar className="text-4xl text-purple-200" />
          </div>
          <div className="text-sm text-purple-100">
            {stats.dueTodayCount} دفعة مستحقة اليوم
          </div>
        </motion.div>

        {/* بطاقة المستحقة هذا الأسبوع */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          onClick={() => {
            setDateFilter('week');
            dispatch(setPaymentFilterStatus('all'));
          }}
          className="card bg-gradient-to-br from-indigo-500 to-indigo-600 text-white cursor-pointer hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-indigo-100 text-sm mb-1">مستحقة هذا الأسبوع</p>
              <p className="text-3xl font-bold">{stats.dueThisWeekAmount.toLocaleString()} ر.س</p>
            </div>
            <FiCalendar className="text-4xl text-indigo-200" />
          </div>
          <div className="text-sm text-indigo-100">
            {stats.dueThisWeekCount} دفعة مستحقة
          </div>
        </motion.div>
      </div>

      {/* إحصائيات حسب الخطة */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card"
      >
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiTrendingUp className="text-primary-600" />
          إحصائيات حسب الخطة
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-purple-50 rounded-lg border-r-4 border-purple-500">
            <p className="text-sm text-gray-600 mb-1">يومي</p>
            <p className="text-2xl font-bold text-gray-800">{stats.byPlan.daily.total.toLocaleString()} ر.س</p>
            <p className="text-xs text-gray-500 mt-1">{stats.byPlan.daily.count} سائق | مدفوع: {stats.byPlan.daily.paid}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg border-r-4 border-blue-500">
            <p className="text-sm text-gray-600 mb-1">أسبوعي</p>
            <p className="text-2xl font-bold text-gray-800">{stats.byPlan.weekly.total.toLocaleString()} ر.س</p>
            <p className="text-xs text-gray-500 mt-1">{stats.byPlan.weekly.count} سائق | مدفوع: {stats.byPlan.weekly.paid}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border-r-4 border-green-500">
            <p className="text-sm text-gray-600 mb-1">شهري</p>
            <p className="text-2xl font-bold text-gray-800">{stats.byPlan.monthly.total.toLocaleString()} ر.س</p>
            <p className="text-xs text-gray-500 mt-1">{stats.byPlan.monthly.count} سائق | مدفوع: {stats.byPlan.monthly.paid}</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg border-r-4 border-orange-500">
            <p className="text-sm text-gray-600 mb-1">سنوي</p>
            <p className="text-2xl font-bold text-gray-800">{stats.byPlan.yearly.total.toLocaleString()} ر.س</p>
            <p className="text-xs text-gray-500 mt-1">{stats.byPlan.yearly.count} سائق | مدفوع: {stats.byPlan.yearly.paid}</p>
          </div>
        </div>
      </motion.div>

      {/* شريط المعادلات (مثل Excel) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card bg-gradient-to-r from-gray-50 to-gray-100 border-2 border-gray-200"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="bg-green-600 text-white px-3 py-1 rounded font-mono text-sm">fx</span>
          <h3 className="text-lg font-bold text-gray-800">معادلات Excel</h3>
          <span className="text-xs text-gray-500">(محسوبة على البيانات المفلترة: {excelFormulas.COUNT} سجل)</span>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* SUM */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-blue-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-mono">=SUM()</span>
            </div>
            <p className="text-xs text-gray-500">المجموع</p>
            <p className="text-lg font-bold text-blue-700">{excelFormulas.SUM.toLocaleString()} ر.س</p>
          </div>

          {/* AVERAGE */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-green-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-mono">=AVERAGE()</span>
            </div>
            <p className="text-xs text-gray-500">المتوسط</p>
            <p className="text-lg font-bold text-green-700">{excelFormulas.AVERAGE.toLocaleString(undefined, {maximumFractionDigits: 0})} ر.س</p>
          </div>

          {/* MAX */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-red-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-mono">=MAX()</span>
            </div>
            <p className="text-xs text-gray-500">الأعلى</p>
            <p className="text-lg font-bold text-red-700">{excelFormulas.MAX.toLocaleString()} ر.س</p>
          </div>

          {/* MIN */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-orange-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-xs font-mono">=MIN()</span>
            </div>
            <p className="text-xs text-gray-500">الأدنى</p>
            <p className="text-lg font-bold text-orange-700">{excelFormulas.MIN.toLocaleString()} ر.س</p>
          </div>

          {/* MEDIAN */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-purple-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs font-mono">=MEDIAN()</span>
            </div>
            <p className="text-xs text-gray-500">الوسيط</p>
            <p className="text-lg font-bold text-purple-700">{excelFormulas.MEDIAN.toLocaleString()} ر.س</p>
          </div>

          {/* COUNT */}
          <div className="bg-white p-3 rounded-lg border border-gray-200 hover:border-indigo-400 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-xs font-mono">=COUNT()</span>
            </div>
            <p className="text-xs text-gray-500">العدد</p>
            <p className="text-lg font-bold text-indigo-700">{excelFormulas.COUNT}</p>
          </div>
        </div>

        {/* صف ثاني من المعادلات */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
          {/* نسبة التحصيل */}
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-xs font-mono">=RATE()</span>
              <span className="text-xs text-gray-500">نسبة التحصيل</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-gray-200 rounded-full h-3">
                <div 
                  className={`h-3 rounded-full ${excelFormulas.COLLECTIONRATE >= 75 ? 'bg-green-500' : excelFormulas.COLLECTIONRATE >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(excelFormulas.COLLECTIONRATE, 100)}%` }}
                />
              </div>
              <span className="text-lg font-bold">{excelFormulas.COLLECTIONRATE.toFixed(1)}%</span>
            </div>
          </div>

          {/* المدفوع */}
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-mono">=SUMIF(مدفوع)</span>
            </div>
            <p className="text-xs text-gray-500">إجمالي المدفوع</p>
            <p className="text-lg font-bold text-green-600">{excelFormulas.SUMPAID.toLocaleString()} ر.س</p>
          </div>

          {/* المتبقي */}
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-xs font-mono">=SUMIF(معلق)</span>
            </div>
            <p className="text-xs text-gray-500">إجمالي المتبقي</p>
            <p className="text-lg font-bold text-orange-600">{excelFormulas.SUMPENDING.toLocaleString()} ر.س</p>
          </div>

          {/* متوسط لكل سائق */}
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-mono">=AVG/DRIVER</span>
            </div>
            <p className="text-xs text-gray-500">متوسط لكل سائق ({excelFormulas.UNIQUEDRIVERS})</p>
            <p className="text-lg font-bold text-blue-600">{excelFormulas.AVGPERDRIVER.toLocaleString(undefined, {maximumFractionDigits: 0})} ر.س</p>
          </div>
        </div>

        {/* الانحراف المعياري */}
        <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs font-mono">=STDEV()</span>
              <span className="text-sm text-gray-600">الانحراف المعياري:</span>
              <span className="font-bold">{excelFormulas.STDEV.toLocaleString(undefined, {maximumFractionDigits: 0})} ر.س</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-500">أعلى 5 مبالغ:</span>
              {excelFormulas.TOP5.map((val, i) => (
                <span key={i} className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs font-mono">
                  {val.toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* عرض التقويم */}
      {viewMode === 'calendar' && (
        <PaymentCalendar 
          payments={filteredPayments} 
          onPaymentClick={handleViewDetails}
        />
      )}

      {/* عرض الرسوم البيانية */}
      {viewMode === 'charts' && (
        <PaymentCharts payments={payments} />
      )}

      {/* عرض الجدول */}
      {viewMode === 'table' && (
      <div className="card">
        {/* شريط البحث والفلاتر */}
        <div className="space-y-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* البحث */}
            <div className="flex-1 relative">
              <FiSearch className="absolute right-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="البحث بالاسم، الرقم، أو رقم الدفعة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pr-10 w-full"
              />
            </div>

            {/* أزرار الإجراءات */}
            <div className="flex gap-2">
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`btn-secondary flex items-center gap-2 ${showAdvancedFilters ? 'bg-primary-100 text-primary-700' : ''}`}
              >
                <FiFilter /> فلاتر متقدمة
              </button>
              {selectedPayments.length > 0 && (
                <button
                  onClick={openBulkConfirmModal}
                  className="btn-primary flex items-center gap-2"
                >
                  <FiCheckCircle /> تحديد كمدفوع ({selectedPayments.length})
                </button>
              )}
            </div>
          </div>

          {/* الفلاتر المتقدمة */}
          {showAdvancedFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg"
            >
              <select
                value={filterStatus}
                onChange={(e) => dispatch(setPaymentFilterStatus(e.target.value))}
                className="input-field"
              >
                <option value="all">جميع الحالات</option>
                <option value="paid">مدفوع</option>
                <option value="pending">معلق</option>
                <option value="overdue">متأخر</option>
              </select>

              <select
                value={filterPlan}
                onChange={(e) => dispatch(setPaymentFilterPlan(e.target.value))}
                className="input-field"
              >
                <option value="all">جميع الخطط</option>
                <option value="daily">يومي</option>
                <option value="weekly">أسبوعي</option>
                <option value="monthly">شهري</option>
                <option value="yearly">سنوي</option>
              </select>

              <select
                value={filterDriver}
                onChange={(e) => setFilterDriver(e.target.value)}
                className="input-field"
              >
                <option value="all">جميع السائقين</option>
                {uniqueDrivers.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>

              <select
                value={filterAmountRange}
                onChange={(e) => setFilterAmountRange(e.target.value)}
                className="input-field"
              >
                <option value="all">نطاق المبلغ</option>
                <option value="less500">أقل من 500 ر.س</option>
                <option value="500to1000">500 - 1,000 ر.س</option>
                <option value="1000to5000">1,000 - 5,000 ر.س</option>
                <option value="more5000">أكثر من 5,000 ر.س</option>
              </select>

              <select
                value={filterPaymentMethod}
                onChange={(e) => setFilterPaymentMethod(e.target.value)}
                className="input-field"
              >
                <option value="all">طريقة الدفع</option>
                <option value="cash">نقدي</option>
                <option value="transfer">تحويل</option>
                <option value="check">شيك</option>
                <option value="card">بطاقة</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="input-field"
              >
                <option value="all">جميع التواريخ</option>
                <option value="today">اليوم</option>
                <option value="week">هذا الأسبوع</option>
                <option value="month">هذا الشهر</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-field"
              >
                <option value="due_date">ترتيب: تاريخ الاستحقاق</option>
                <option value="amount">المبلغ</option>
                <option value="driver_name">اسم السائق</option>
                <option value="paid_date">تاريخ الدفع</option>
                <option value="status">الحالة</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="input-field"
              >
                <option value="asc">تصاعدي</option>
                <option value="desc">تنازلي</option>
              </select>

              {/* فلتر نطاق التاريخ */}
              <div className="flex gap-2 col-span-2">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 block mb-1">من تاريخ</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="input-field w-full"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-500 block mb-1">إلى تاريخ</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="input-field w-full"
                  />
                </div>
              </div>

              {/* زر التجميع حسب السائق */}
              <button
                onClick={() => setGroupByDriver(!groupByDriver)}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                  groupByDriver 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <FiUsers className="w-4 h-4" />
                تجميع حسب السائق
              </button>
            </motion.div>
          )}

          {/* شريط الفلاتر النشطة */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 pt-3 border-t">
              <span className="text-sm text-gray-500">الفلاتر النشطة:</span>
              {filterStatus !== 'all' && (
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs flex items-center gap-1">
                  الحالة: {getStatusText(filterStatus)}
                  <button onClick={() => dispatch(setPaymentFilterStatus('all'))} className="hover:text-blue-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {filterPlan !== 'all' && (
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs flex items-center gap-1">
                  الخطة: {getPlanText(filterPlan)}
                  <button onClick={() => dispatch(setPaymentFilterPlan('all'))} className="hover:text-purple-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {filterDriver !== 'all' && (
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs flex items-center gap-1">
                  السائق: {uniqueDrivers.find(d => String(d.id) === String(filterDriver))?.name}
                  <button onClick={() => setFilterDriver('all')} className="hover:text-green-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {filterAmountRange !== 'all' && (
                <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs flex items-center gap-1">
                  المبلغ: {filterAmountRange === 'less500' ? 'أقل من 500' : filterAmountRange === '500to1000' ? '500-1000' : filterAmountRange === '1000to5000' ? '1000-5000' : 'أكثر من 5000'}
                  <button onClick={() => setFilterAmountRange('all')} className="hover:text-orange-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {filterPaymentMethod !== 'all' && (
                <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs flex items-center gap-1">
                  طريقة الدفع: {getPaymentMethodText(filterPaymentMethod)}
                  <button onClick={() => setFilterPaymentMethod('all')} className="hover:text-indigo-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {dateFilter !== 'all' && (
                <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs flex items-center gap-1">
                  التاريخ: {dateFilter === 'today' ? 'اليوم' : dateFilter === 'week' ? 'هذا الأسبوع' : 'هذا الشهر'}
                  <button onClick={() => setDateFilter('all')} className="hover:text-red-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              {searchQuery && (
                <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs flex items-center gap-1">
                  البحث: {searchQuery}
                  <button onClick={() => setSearchQuery('')} className="hover:text-gray-900"><FiX className="w-3 h-3" /></button>
                </span>
              )}
              <button 
                onClick={clearAllFilters}
                className="px-2 py-1 bg-gray-200 text-gray-700 rounded-full text-xs hover:bg-gray-300"
              >
                مسح الكل
              </button>
            </div>
          )}

          {/* معلومات النتائج */}
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div>
              عرض {paginatedPayments.length} من {filteredPayments.length} مدفوعات
              {searchQuery && ` (نتائج البحث عن "${searchQuery}")`}
            </div>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="input-field w-32"
            >
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="200">200</option>
              <option value="500">500</option>
            </select>
          </div>
        </div>

        {paginatedPayments.length === 0 ? (
          <EmptyState
            icon={FiDollarSign}
            title="لا توجد مدفوعات"
            description="لم يتم إضافة أي مدفوعات بعد. ابدأ بإضافة دفعة جديدة للنظام."
            action={{
              label: 'إضافة دفعة',
              onClick: handleAddPayment
            }}
          />
        ) : groupByDriver && groupedByDriver ? (
          /* عرض التجميع حسب السائق */
          <div className="space-y-4">
            {groupedByDriver.map((group, idx) => (
              <div key={idx} className="border rounded-lg overflow-hidden">
                <div className="bg-gray-100 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FiUsers className="text-blue-600" />
                    <div>
                      <span className="font-bold text-gray-800">{group.driver_name}</span>
                      {group.driver_phone && <span className="text-sm text-gray-500 mr-2">({group.driver_phone})</span>}
                    </div>
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">{group.payments.length} دفعة</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-gray-600">الإجمالي: <strong className="text-gray-800">{group.totalAmount.toLocaleString()} ر.س</strong></span>
                    <span className="text-green-600">مدفوع: <strong>{group.paidAmount.toLocaleString()} ر.س</strong></span>
                    <span className="text-orange-600">متبقي: <strong>{group.pendingAmount.toLocaleString()} ر.س</strong></span>
                  </div>
                </div>
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">المبلغ</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">الخطة</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">الاستحقاق</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">الدفع</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">الحالة</th>
                      <th className="px-4 py-2 text-center text-xs font-semibold text-gray-600">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {group.payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 text-sm font-bold">{parseFloat(payment.amount || 0).toLocaleString()} ر.س</td>
                        <td className="px-4 py-2 text-sm">{getPlanText(payment.plan)}</td>
                        <td className="px-4 py-2 text-sm text-gray-600">{payment.due_date}</td>
                        <td className="px-4 py-2 text-sm text-gray-600">{payment.paid_date || '-'}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(payment.status)}`}>
                            {getStatusText(payment.status)}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button onClick={() => handleViewDetails(payment)} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                            <FiEye className="w-4 h-4" />
                          </button>
                          {payment.status !== 'paid' && payment.status !== 'completed' && (
                            <button onClick={() => handleMarkAsPaid(payment)} className="p-1 text-green-600 hover:bg-green-50 rounded mr-1">
                              <FiCheckCircle className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={selectedPayments.length === paginatedPayments.length && paginatedPayments.length > 0}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">#</th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('driver_name')}
                  >
                    <SortIcon column="driver_name" />السائق
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المركبة</th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('amount')}
                  >
                    <SortIcon column="amount" />المبلغ
                  </th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('plan')}
                  >
                    <SortIcon column="plan" />الخطة
                  </th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('due_date')}
                  >
                    <SortIcon column="due_date" />تاريخ الاستحقاق
                  </th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('paid_date')}
                  >
                    <SortIcon column="paid_date" />تاريخ الدفع
                  </th>
                  <th 
                    className="px-4 py-3 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('status')}
                  >
                    <SortIcon column="status" />الحالة
                  </th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <AnimatePresence>
                  {paginatedPayments.map((payment, index) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                      index={index}
                      currentPage={currentPage}
                      itemsPerPage={itemsPerPage}
                      selectedPayments={selectedPayments}
                      onSelect={handleSelectPayment}
                      onViewDetails={handleViewDetails}
                      onEdit={handleEditPayment}
                      onPrintReceipt={handlePrintReceipt}
                      onMarkAsPaid={handleMarkAsPaid}
                      onDelete={openDeleteModal}
                      getStatusColor={getStatusColor}
                      getStatusText={getStatusText}
                      getPlanText={getPlanText}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
              {/* صف المجاميع */}
              <tfoot className="bg-gray-100 border-t-2 border-gray-300">
                <tr className="font-bold">
                  <td className="px-4 py-3 text-center" colSpan="2">
                    <span className="text-gray-600">المجموع ({tableTotals.count})</span>
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-gray-700" colSpan="2">
                    {tableTotals.count} دفعة
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-blue-700">
                    {tableTotals.totalAmount.toLocaleString()} ر.س
                  </td>
                  <td className="px-4 py-3 text-right text-sm text-gray-600" colSpan="2">
                    <div className="flex flex-col text-xs">
                      <span className="text-green-600">مدفوع: {tableTotals.paidAmount.toLocaleString()} ر.س</span>
                      <span className="text-orange-600">معلق: {tableTotals.pendingAmount.toLocaleString()} ر.س</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-sm" colSpan="2">
                    <div className="flex gap-2 justify-end">
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">{tableTotals.paidCount} مدفوع</span>
                      <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs">{tableTotals.pendingCount} معلق</span>
                      <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">{tableTotals.overdueCount} متأخر</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredPayments.length}
          />
        )}
      </div>
      )}

      <PaymentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSavePayment}
        payment={selectedPayment}
      />

      <MarkAsPaidModal
        isOpen={isPaidModalOpen}
        onClose={() => {
          setIsPaidModalOpen(false);
          dispatch(fetchPayments());
        }}
        payment={selectedPayment}
      />

      <PaymentDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        payment={selectedPayment}
        onEdit={(p) => {
          setIsDetailsModalOpen(false);
          handleEditPayment(p);
        }}
        onMarkAsPaid={(p) => {
          setIsDetailsModalOpen(false);
          handleMarkAsPaid(p);
        }}
        onPrint={(p) => {
          setIsDetailsModalOpen(false);
          handlePrintReceipt(p);
        }}
      />

      <PaymentReceipt
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        payment={selectedPayment}
      />

      <GeneratePaymentsModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
      />

      <PaymentReminders
        isOpen={isRemindersModalOpen}
        onClose={() => setIsRemindersModalOpen(false)}
      />

      {/* Modal تأكيد الحذف */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setPaymentToDelete(null);
        }}
        onConfirm={handleDeletePayment}
        title="تأكيد حذف الدفعة"
        message={`هل أنت متأكد من حذف دفعة السائق "${paymentToDelete?.driver_name}" بمبلغ ${parseFloat(paymentToDelete?.amount || 0).toLocaleString()} ر.س؟`}
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
        loading={actionLoading}
      />

      {/* Modal تأكيد التحديث الجماعي */}
      <ConfirmModal
        isOpen={isBulkConfirmOpen}
        onClose={() => setIsBulkConfirmOpen(false)}
        onConfirm={handleBulkMarkAsPaid}
        title="تأكيد التحديث الجماعي"
        message={`هل تريد تحديد ${selectedPayments.length} دفعة كمدفوعة؟`}
        confirmText="تأكيد"
        cancelText="إلغاء"
        type="info"
        loading={actionLoading}
      />
    </div>
  );
};

export default Payments;
