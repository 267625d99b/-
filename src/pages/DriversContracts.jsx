import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiUsers, FiDollarSign, FiTrendingUp, FiCalendar,
  FiCheckCircle, FiAlertCircle, FiClock, FiSearch,
  FiFilter, FiDownload, FiEye, FiTruck, FiPercent,
  FiPlus, FiEdit2, FiTrash2, FiGrid, FiList, FiX,
  FiAlertTriangle
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { fetchOwnershipVehicles, createOwnershipVehicle, modifyOwnershipVehicle, removeOwnershipVehicle } from '../store/slices/ownershipVehiclesSlice';
import { fetchPayments, createPayment, modifyPayment, removePayment } from '../store/slices/paymentsSlice';
import { fetchDrivers } from '../store/slices/driversSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import { exportToCSV, exportToExcel } from '../utils/exportUtils';
import Pagination from '../components/common/Pagination';
import { useTheme } from '../contexts/ThemeContext';

// Lazy load modals
const ContractTypeModal = memo(({ isOpen, onClose, onSelect }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">اختر نوع العقد</h2>
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => onSelect('ownership')}
            className="p-6 border-2 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all"
          >
            <FiTruck className="text-4xl text-purple-600 mx-auto mb-2" />
            <p className="font-bold">عقد تمليك</p>
          </button>
          <button
            onClick={() => onSelect('rental')}
            className="p-6 border-2 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all"
          >
            <FiCalendar className="text-4xl text-green-600 mx-auto mb-2" />
            <p className="font-bold">عقد إيجار</p>
          </button>
        </div>
        <button onClick={onClose} className="mt-4 w-full btn-secondary">إلغاء</button>
      </div>
    </div>
  );
});

// Modal تفاصيل العقد
const ContractDetailsModal = memo(({ isOpen, onClose, contract }) => {
  if (!isOpen || !contract) return null;
  
  const completionPercentage = contract.amount > 0 ? Math.round((contract.paid / contract.amount) * 100) : 0;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">تفاصيل العقد</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <FiX className="w-5 h-5" />
          </button>
        </div>
        
        {/* نوع العقد */}
        <div className="flex items-center gap-3 mb-6">
          <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
            contract.type === 'ownership' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
          }`}>
            {contract.type === 'ownership' ? '🚗 عقد تمليك' : '📅 عقد إيجار'}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            contract.status === 'active' ? 'bg-green-100 text-green-700' :
            contract.status === 'completed' || contract.status === 'paid' ? 'bg-blue-100 text-blue-700' :
            'bg-red-100 text-red-700'
          }`}>
            {contract.status === 'active' ? 'نشط' : contract.status === 'completed' || contract.status === 'paid' ? 'مكتمل' : 'متعثر'}
          </span>
        </div>

        {/* معلومات أساسية */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">السائق</p>
            <p className="font-bold text-lg">{contract.driver_name}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">المركبة</p>
            <p className="font-bold text-lg">{contract.vehicle || '-'}</p>
          </div>
          {contract.start_date && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">تاريخ البدء</p>
              <p className="font-bold">{contract.start_date}</p>
            </div>
          )}
          {contract.installments_count !== undefined && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">عدد الأقساط</p>
              <p className="font-bold">{contract.installments_remaining || 0} / {contract.installments_count || 0}</p>
            </div>
          )}
        </div>

        {/* المعلومات المالية */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-5 mb-6">
          <h3 className="font-bold text-gray-800 mb-4">المعلومات المالية</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">إجمالي المبلغ</p>
              <p className="text-xl font-bold text-gray-800">{contract.amount.toLocaleString()} ر.س</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">المدفوع</p>
              <p className="text-xl font-bold text-green-600">{contract.paid.toLocaleString()} ر.س</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">المتبقي</p>
              <p className="text-xl font-bold text-orange-600">{contract.remaining.toLocaleString()} ر.س</p>
            </div>
          </div>
        </div>

        {/* شريط التقدم */}
        <div className="mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">نسبة الإنجاز</span>
            <span className="font-bold">{completionPercentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div 
              className={`h-4 rounded-full transition-all ${
                completionPercentage >= 75 ? 'bg-green-500' :
                completionPercentage >= 50 ? 'bg-blue-500' :
                completionPercentage >= 25 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        <button onClick={onClose} className="w-full btn-primary">إغلاق</button>
      </motion.div>
    </div>
  );
});

const DriversContracts = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};
  
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDriver, setFilterDriver] = useState('all');
  const [filterVehicle, setFilterVehicle] = useState('all');
  const [filterCompletion, setFilterCompletion] = useState('all');
  const [filterDateRange, setFilterDateRange] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [viewMode, setViewMode] = useState('table');
  const [dataLoaded, setDataLoaded] = useState(false);
  
  const { ownershipVehicles, loading: ownershipLoading } = useSelector(state => state.ownershipVehicles);
  const { payments, loading: paymentsLoading } = useSelector(state => state.payments);
  const { drivers } = useSelector(state => state.drivers);
  const { vehicles } = useSelector(state => state.vehicles);

  // تحميل البيانات مرة واحدة فقط
  useEffect(() => {
    if (!dataLoaded) {
      Promise.all([
        dispatch(fetchOwnershipVehicles()),
        dispatch(fetchPayments()),
        dispatch(fetchDrivers()),
        dispatch(fetchVehicles()),
      ]).then(() => setDataLoaded(true));
    }
  }, [dispatch, dataLoaded]);

  // حساب IDs مرة واحدة
  const ownershipDriverIds = useMemo(() => 
    new Set(ownershipVehicles.map(o => o.driver_id)), 
    [ownershipVehicles]
  );

  // قائمة المركبات الفريدة من عقود التمليك
  const uniqueVehicles = useMemo(() => {
    const vehiclePlates = [...new Set(ownershipVehicles.map(o => o.vehicle_plate).filter(Boolean))];
    return vehiclePlates.sort();
  }, [ownershipVehicles]);

  // إحصائيات مبسطة
  const stats = useMemo(() => {
    const ownershipActive = ownershipVehicles.filter(v => v.status === 'active').length;
    const ownershipCompleted = ownershipVehicles.filter(v => v.status === 'completed').length;
    const ownershipDefaulted = ownershipVehicles.filter(v => v.status === 'defaulted').length;
    
    const rentalPayments = payments.filter(p => !ownershipDriverIds.has(p.driver_id));
    const rentalDrivers = new Set(rentalPayments.map(p => p.driver_id)).size;
    const overduePayments = rentalPayments.filter(p => p.status === 'overdue').length;
    
    return {
      totalDrivers: drivers.length,
      ownershipCount: ownershipVehicles.length,
      ownershipActive,
      ownershipCompleted,
      ownershipDefaulted,
      rentalDrivers,
      rentalPayments: rentalPayments.length,
      overduePayments,
      totalDefaulted: ownershipDefaulted + overduePayments,
      noContract: Math.max(0, drivers.length - ownershipDriverIds.size - rentalDrivers),
      ownershipValue: ownershipVehicles.reduce((sum, v) => sum + parseFloat(v.total_price || 0), 0),
      ownershipPaid: ownershipVehicles.reduce((sum, v) => sum + parseFloat(v.paid_amount || 0) + parseFloat(v.down_payment || 0), 0),
      rentalTotal: rentalPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
      rentalPaid: rentalPayments.filter(p => ['paid', 'completed'].includes(p.status)).reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    };
  }, [ownershipVehicles, payments, drivers, ownershipDriverIds]);

  // قائمة العقود - محسّنة
  const allContracts = useMemo(() => {
    const ownership = ownershipVehicles.map(o => {
      const completionPct = o.total_price > 0 ? Math.round(((parseFloat(o.paid_amount || 0) + parseFloat(o.down_payment || 0)) / parseFloat(o.total_price)) * 100) : 0;
      return {
        id: `ownership-${o.id}`,
        originalId: o.id,
        type: 'ownership',
        driver_id: o.driver_id,
        driver_name: o.driver_name,
        vehicle: o.vehicle_plate,
        amount: parseFloat(o.total_price || 0),
        paid: parseFloat(o.paid_amount || 0) + parseFloat(o.down_payment || 0),
        remaining: parseFloat(o.remaining_amount || 0),
        status: o.status,
        completion: completionPct,
        start_date: o.start_date || o.created_at,
        installments_count: o.installments_count || 0,
        installments_remaining: o.installments_remaining || Math.ceil(parseFloat(o.remaining_amount || 0) / parseFloat(o.monthly_payment || 1)),
      };
    });

    // تجميع مدفوعات الإيجار حسب السائق
    const rentalByDriver = new Map();
    payments.forEach(p => {
      if (ownershipDriverIds.has(p.driver_id)) return;
      
      if (!rentalByDriver.has(p.driver_id)) {
        rentalByDriver.set(p.driver_id, {
          id: `rental-${p.driver_id}`,
          originalId: p.driver_id,
          type: 'rental',
          driver_id: p.driver_id,
          driver_name: p.driver_name || 'غير معروف',
          vehicle: '-',
          amount: 0,
          paid: 0,
          remaining: 0,
          status: 'active',
          hasOverdue: false,
          count: 0,
          completion: 0,
          start_date: p.created_at,
          installments_count: 0,
          installments_remaining: 0,
        });
      }
      
      const rental = rentalByDriver.get(p.driver_id);
      rental.amount += parseFloat(p.amount || 0);
      rental.count++;
      rental.installments_count++;
      
      if (['paid', 'completed'].includes(p.status)) {
        rental.paid += parseFloat(p.amount || 0);
      } else {
        rental.remaining += parseFloat(p.amount || 0);
        rental.installments_remaining++;
        if (p.status === 'overdue') rental.hasOverdue = true;
      }
    });

    // تحديد حالة الإيجار ونسبة الإنجاز
    rentalByDriver.forEach(rental => {
      if (rental.hasOverdue) rental.status = 'overdue';
      else if (rental.remaining === 0) rental.status = 'paid';
      rental.completion = rental.amount > 0 ? Math.round((rental.paid / rental.amount) * 100) : 0;
    });

    return [...ownership, ...Array.from(rentalByDriver.values())];
  }, [ownershipVehicles, payments, ownershipDriverIds]);

  // فلترة العقود
  const filteredContracts = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return allContracts.filter(contract => {
      // فلتر التبويب
      if (activeTab !== 'all' && contract.type !== activeTab) return false;
      
      // فلتر الحالة
      if (filterStatus !== 'all' && contract.status !== filterStatus) return false;
      
      // فلتر السائق
      if (filterDriver !== 'all' && String(contract.driver_id) !== String(filterDriver)) return false;
      
      // فلتر المركبة (للتمليك فقط)
      if (filterVehicle !== 'all' && contract.vehicle !== filterVehicle) return false;
      
      // فلتر نسبة الإنجاز
      if (filterCompletion !== 'all') {
        const completion = contract.completion || 0;
        if (filterCompletion === 'less25' && completion >= 25) return false;
        if (filterCompletion === '25to50' && (completion < 25 || completion >= 50)) return false;
        if (filterCompletion === '50to75' && (completion < 50 || completion >= 75)) return false;
        if (filterCompletion === 'more75' && completion < 75) return false;
      }
      
      // فلتر التاريخ
      if (filterDateRange !== 'all' && contract.start_date) {
        const contractDate = new Date(contract.start_date);
        const today = new Date();
        const daysDiff = Math.floor((today - contractDate) / (1000 * 60 * 60 * 24));
        
        if (filterDateRange === 'last30' && daysDiff > 30) return false;
        if (filterDateRange === 'last90' && daysDiff > 90) return false;
        if (filterDateRange === 'last180' && daysDiff > 180) return false;
        if (filterDateRange === 'last365' && daysDiff > 365) return false;
      }
      
      // البحث بالاسم أو رقم اللوحة
      if (query) {
        const matchesName = contract.driver_name?.toLowerCase().includes(query);
        const matchesVehicle = contract.vehicle?.toLowerCase().includes(query);
        if (!matchesName && !matchesVehicle) return false;
      }
      
      return true;
    });
  }, [allContracts, activeTab, searchQuery, filterStatus, filterDriver, filterVehicle, filterCompletion, filterDateRange]);

  const totalPages = Math.ceil(filteredContracts.length / itemsPerPage);
  const paginatedContracts = filteredContracts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusColor = useCallback((status) => {
    const colors = {
      active: 'bg-green-100 text-green-700',
      completed: 'bg-blue-100 text-blue-700',
      paid: 'bg-blue-100 text-blue-700',
      defaulted: 'bg-red-100 text-red-700',
      overdue: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  }, []);

  const getStatusText = useCallback((status) => {
    const texts = { active: 'نشط', completed: 'مكتمل', paid: 'مدفوع', defaulted: 'متعثر', overdue: 'متأخر' };
    return texts[status] || status;
  }, []);

  const handleExport = useCallback(() => {
    const data = filteredContracts.map(c => ({
      'النوع': c.type === 'ownership' ? 'تمليك' : 'إيجار',
      'السائق': c.driver_name,
      'المركبة': c.vehicle || '-',
      'إجمالي المبلغ': c.amount,
      'المدفوع': c.paid,
      'المتبقي': c.remaining,
      'نسبة الإنجاز': `${c.completion || 0}%`,
      'تاريخ البدء': c.start_date || '-',
      'الأقساط المتبقية': c.installments_remaining || '-',
      'الحالة': getStatusText(c.status),
    }));
    exportToExcel(data, 'عقود_السائقين');
    toast.success('تم تصدير البيانات');
  }, [filteredContracts, getStatusText]);

  const handleViewDetails = useCallback((contract) => {
    setSelectedContract(contract);
    setIsDetailsModalOpen(true);
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilterStatus('all');
    setFilterDriver('all');
    setFilterVehicle('all');
    setFilterCompletion('all');
    setFilterDateRange('all');
    setSearchQuery('');
  }, []);

  const hasActiveFilters = filterStatus !== 'all' || filterDriver !== 'all' || filterVehicle !== 'all' || filterCompletion !== 'all' || filterDateRange !== 'all';

  const handleSelectContractType = useCallback((type) => {
    setIsTypeModalOpen(false);
    if (type === 'ownership') {
      navigate('/ownership-vehicles');
    } else {
      navigate('/payments');
    }
  }, [navigate]);

  const isLoading = ownershipLoading || paymentsLoading;

  return (
    <div className="space-y-6">
      {/* العنوان */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">عقود السائقين</h1>
          <p className="text-gray-600 mt-1">نظرة شاملة على جميع عقود التمليك والإيجار</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
            <FiDownload /> تصدير
          </button>
          <button onClick={() => setIsTypeModalOpen(true)} className="btn-primary flex items-center gap-2">
            <FiPlus /> إضافة عقد جديد
          </button>
        </div>
      </div>

      {/* إحصائيات سريعة */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card text-center">
          <FiUsers className="text-3xl text-blue-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">إجمالي السائقين</p>
          <p className="text-2xl font-bold">{stats.totalDrivers}</p>
        </div>
        <div className="card text-center bg-purple-50">
          <FiTruck className="text-3xl text-purple-500 mx-auto mb-2" />
          <p className="text-sm text-purple-600">عقود تمليك</p>
          <p className="text-2xl font-bold text-purple-700">{stats.ownershipCount}</p>
        </div>
        <div className="card text-center bg-green-50">
          <FiCalendar className="text-3xl text-green-500 mx-auto mb-2" />
          <p className="text-sm text-green-600">سائقي إيجار</p>
          <p className="text-2xl font-bold text-green-700">{stats.rentalDrivers}</p>
        </div>
        <motion.div 
          className="card text-center bg-red-50 cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => setFilterStatus('overdue')}
          whileHover={{ scale: 1.02 }}
        >
          <FiAlertTriangle className="text-3xl text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">عقود متعثرة</p>
          <p className="text-2xl font-bold text-red-700">{stats.totalDefaulted}</p>
        </motion.div>
        <div className="card text-center bg-gray-50">
          <FiAlertCircle className="text-3xl text-gray-500 mx-auto mb-2" />
          <p className="text-sm text-gray-600">بدون عقد</p>
          <p className="text-2xl font-bold text-gray-700">{stats.noContract}</p>
        </div>
      </div>

      {/* إحصائيات مالية */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <FiTruck className="text-purple-600" /> التمليك
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-purple-50 rounded-lg">
              <p className="text-xs text-gray-600">إجمالي القيمة</p>
              <p className="text-lg font-bold text-purple-700">{stats.ownershipValue.toLocaleString()} ر.س</p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <p className="text-xs text-gray-600">المحصل</p>
              <p className="text-lg font-bold text-green-700">{stats.ownershipPaid.toLocaleString()} ر.س</p>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <FiCalendar className="text-green-600" /> الإيجار
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-green-50 rounded-lg">
              <p className="text-xs text-gray-600">إجمالي المدفوعات</p>
              <p className="text-lg font-bold text-green-700">{stats.rentalTotal.toLocaleString()} ر.س</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-gray-600">المحصل</p>
              <p className="text-lg font-bold text-blue-700">{stats.rentalPaid.toLocaleString()} ر.س</p>
            </div>
          </div>
        </div>
      </div>

      {/* جدول العقود */}
      <div className="card">
        <div className="flex flex-col gap-4 mb-6">
          {/* الصف الأول: التبويبات وأزرار العرض */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* التبويبات */}
            <div className="flex gap-2">
              {[
                { key: 'all', label: 'الكل', count: allContracts.length },
                { key: 'ownership', label: 'تمليك', count: stats.ownershipCount },
                { key: 'rental', label: 'إيجار', count: stats.rentalDrivers },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); setCurrentPage(1); }}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === tab.key
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            {/* أزرار تبديل العرض */}
            <div className="flex border rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2.5 ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
              >
                <FiGrid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2.5 ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
              >
                <FiList className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* الصف الثاني: البحث والفلاتر */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* البحث */}
            <div className="flex-1 relative">
              <FiSearch className="absolute right-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="البحث بالاسم أو رقم اللوحة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pr-10 w-full"
              />
            </div>

            {/* فلتر الحالة */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input-field w-40"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">نشط</option>
              <option value="completed">مكتمل</option>
              <option value="paid">مدفوع</option>
              <option value="overdue">متأخر</option>
              <option value="defaulted">متعثر</option>
            </select>

            {/* فلتر السائق */}
            <select
              value={filterDriver}
              onChange={(e) => setFilterDriver(e.target.value)}
              className="input-field w-44"
            >
              <option value="all">جميع السائقين</option>
              {drivers.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            {/* فلتر المركبة */}
            {activeTab !== 'rental' && (
              <select
                value={filterVehicle}
                onChange={(e) => setFilterVehicle(e.target.value)}
                className="input-field w-40"
              >
                <option value="all">جميع المركبات</option>
                {uniqueVehicles.map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            )}

            {/* فلتر نسبة الإنجاز */}
            <select
              value={filterCompletion}
              onChange={(e) => setFilterCompletion(e.target.value)}
              className="input-field w-40"
            >
              <option value="all">نسبة الإنجاز</option>
              <option value="less25">أقل من 25%</option>
              <option value="25to50">25% - 50%</option>
              <option value="50to75">50% - 75%</option>
              <option value="more75">أكثر من 75%</option>
            </select>

            {/* فلتر التاريخ */}
            <select
              value={filterDateRange}
              onChange={(e) => setFilterDateRange(e.target.value)}
              className="input-field w-40"
            >
              <option value="all">جميع الفترات</option>
              <option value="last30">آخر 30 يوم</option>
              <option value="last90">آخر 3 أشهر</option>
              <option value="last180">آخر 6 أشهر</option>
              <option value="last365">آخر سنة</option>
            </select>
          </div>

          {/* شريط الفلاتر النشطة */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 pt-4 border-t">
              <span className="text-sm text-gray-500">الفلاتر النشطة:</span>
              {filterStatus !== 'all' && (
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs flex items-center gap-1">
                  الحالة: {getStatusText(filterStatus)}
                  <button onClick={() => setFilterStatus('all')} className="hover:text-blue-900">×</button>
                </span>
              )}
              {filterDriver !== 'all' && (
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs flex items-center gap-1">
                  السائق: {drivers.find(d => String(d.id) === String(filterDriver))?.name}
                  <button onClick={() => setFilterDriver('all')} className="hover:text-purple-900">×</button>
                </span>
              )}
              {filterVehicle !== 'all' && (
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs flex items-center gap-1">
                  المركبة: {filterVehicle}
                  <button onClick={() => setFilterVehicle('all')} className="hover:text-green-900">×</button>
                </span>
              )}
              {filterCompletion !== 'all' && (
                <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs flex items-center gap-1">
                  الإنجاز: {filterCompletion === 'less25' ? 'أقل من 25%' : filterCompletion === '25to50' ? '25-50%' : filterCompletion === '50to75' ? '50-75%' : 'أكثر من 75%'}
                  <button onClick={() => setFilterCompletion('all')} className="hover:text-orange-900">×</button>
                </span>
              )}
              {filterDateRange !== 'all' && (
                <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs flex items-center gap-1">
                  الفترة: {filterDateRange === 'last30' ? '30 يوم' : filterDateRange === 'last90' ? '3 أشهر' : filterDateRange === 'last180' ? '6 أشهر' : 'سنة'}
                  <button onClick={() => setFilterDateRange('all')} className="hover:text-indigo-900">×</button>
                </span>
              )}
              <button 
                onClick={clearAllFilters}
                className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs hover:bg-gray-200"
              >
                مسح الكل
              </button>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">جاري التحميل...</p>
          </div>
        ) : paginatedContracts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FiUsers className="text-5xl mx-auto mb-4 opacity-50" />
            <p>لا توجد عقود مطابقة</p>
          </div>
        ) : viewMode === 'grid' ? (
          /* عرض البطاقات */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {paginatedContracts.map((contract) => (
                <motion.div
                  key={contract.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border"
                >
                  <div className={`p-3 ${contract.type === 'ownership' ? 'bg-purple-50' : 'bg-green-50'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        contract.type === 'ownership' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {contract.type === 'ownership' ? '🚗 تمليك' : '📅 إيجار'}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(contract.status)}`}>
                        {getStatusText(contract.status)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <h3 className="font-bold text-gray-800 mb-2">{contract.driver_name}</h3>
                    {contract.vehicle && contract.vehicle !== '-' && (
                      <p className="text-sm text-gray-600 mb-2 flex items-center gap-1">
                        <FiTruck className="w-4 h-4" /> {contract.vehicle}
                      </p>
                    )}
                    
                    <div className="space-y-2 text-sm mb-3">
                      <div className="flex justify-between">
                        <span className="text-gray-500">المبلغ:</span>
                        <span className="font-bold">{contract.amount.toLocaleString()} ر.س</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">المدفوع:</span>
                        <span className="text-green-600 font-medium">{contract.paid.toLocaleString()} ر.س</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">المتبقي:</span>
                        <span className="text-orange-600 font-medium">{contract.remaining.toLocaleString()} ر.س</span>
                      </div>
                    </div>

                    {/* شريط التقدم */}
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-500">الإنجاز</span>
                        <span className="font-bold">{contract.completion}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            contract.completion >= 75 ? 'bg-green-500' :
                            contract.completion >= 50 ? 'bg-blue-500' :
                            contract.completion >= 25 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${contract.completion}%` }}
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => handleViewDetails(contract)}
                      className="w-full btn-primary py-2 text-sm flex items-center justify-center gap-2"
                    >
                      <FiEye /> عرض التفاصيل
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          /* عرض الجدول */
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">النوع</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">السائق</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المركبة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المبلغ</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المدفوع</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المتبقي</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الإنجاز</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">تاريخ البدء</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الأقساط المتبقية</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الحالة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedContracts.map((contract) => (
                  <tr key={contract.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        contract.type === 'ownership' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {contract.type === 'ownership' ? 'تمليك' : 'إيجار'}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-medium text-gray-800">{contract.driver_name}</td>
                    <td className="px-4 py-4 text-gray-700">
                      {contract.vehicle && contract.vehicle !== '-' ? (
                        <span className="flex items-center gap-1">
                          <FiTruck className="w-3 h-3 text-gray-400" />
                          {contract.vehicle}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-4 font-bold">{contract.amount.toLocaleString()} ر.س</td>
                    <td className="px-4 py-4 text-green-600">{contract.paid.toLocaleString()} ر.س</td>
                    <td className="px-4 py-4 text-orange-600">{contract.remaining.toLocaleString()} ر.س</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              contract.completion >= 75 ? 'bg-green-500' :
                              contract.completion >= 50 ? 'bg-blue-500' :
                              contract.completion >= 25 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${contract.completion}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium">{contract.completion}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-700 text-sm">
                      {contract.start_date ? new Date(contract.start_date).toLocaleDateString('ar-SA') : '-'}
                    </td>
                    <td className="px-4 py-4 text-gray-700">
                      {contract.installments_remaining !== undefined ? contract.installments_remaining : '-'}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(contract.status)}`}>
                        {getStatusText(contract.status)}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleViewDetails(contract)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="عرض التفاصيل"
                        >
                          <FiEye />
                        </button>
                        <button
                          onClick={() => navigate(contract.type === 'ownership' ? '/ownership-vehicles' : '/payments')}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          title="الذهاب للصفحة"
                        >
                          <FiTrendingUp />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredContracts.length}
          />
        )}
      </div>

      {/* Modal اختيار نوع العقد */}
      <ContractTypeModal
        isOpen={isTypeModalOpen}
        onClose={() => setIsTypeModalOpen(false)}
        onSelect={handleSelectContractType}
      />

      {/* Modal تفاصيل العقد */}
      <ContractDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        contract={selectedContract}
      />
    </div>
  );
};

export default DriversContracts;
