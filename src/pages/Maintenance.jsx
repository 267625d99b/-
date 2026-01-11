import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchMaintenance, 
  createMaintenance, 
  modifyMaintenance, 
  removeMaintenance,
  fetchMaintenanceStats,
  fetchUpcomingMaintenance,
  fetchOverdueMaintenance,
  setSearchQuery,
  setFilterType,
  setFilterStatus,
  clearFilters
} from '../store/slices/maintenanceSlice';
import {
  fetchAccidents, fetchViolations, fetchAccidentsStats,
  deleteAccident, deleteViolation, payViolation
} from '../store/slices/accidentsSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import { fetchDrivers } from '../store/slices/driversSlice';
import { 
  FiPlus, FiSearch, FiFilter, FiTool, FiEdit2, FiTrash2, FiEye, 
  FiAlertCircle, FiClock, FiDownload, FiAlertTriangle, FiFileText,
  FiDollarSign, FiUser, FiTruck, FiCalendar, FiMapPin
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import MaintenanceModal from '../components/Maintenance/MaintenanceModal';
import MaintenanceDetailsModal from '../components/Maintenance/MaintenanceDetailsModal';
import AccidentModal from '../components/Accidents/AccidentModal';
import ViolationModal from '../components/Accidents/ViolationModal';
import AccidentDetailsModal from '../components/Accidents/AccidentDetailsModal';
import ConfirmModal from '../components/common/ConfirmModal';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { exportToCSV, exportToExcel } from '../utils/exportUtils';
import { formatCurrency, formatDate } from '../utils/formatters';
import { useTheme } from '../contexts/ThemeContext';

const Maintenance = () => {
  const dispatch = useDispatch();
  const { maintenance, searchQuery, filterType, filterStatus, loading, upcoming, overdue } = useSelector(state => state.maintenance);
  const { accidents, violations, stats: accidentsStats } = useSelector(state => state.accidents);
  const { vehicles } = useSelector(state => state.vehicles);
  const { drivers } = useSelector(state => state.drivers);
  const { currentTheme } = useTheme();

  // التبويب الرئيسي
  const [activeMainTab, setActiveMainTab] = useState('maintenance');
  
  // حالات الصيانة
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedMaintenance, setSelectedMaintenance] = useState(null);
  const [maintenanceToDelete, setMaintenanceToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(25);

  // حالات الحوادث والمخالفات
  const [activeAccidentTab, setActiveAccidentTab] = useState('accidents');
  const [accidentSearchQuery, setAccidentSearchQuery] = useState('');
  const [accidentFilterStatus, setAccidentFilterStatus] = useState('all');
  const [accidentFilterSeverity, setAccidentFilterSeverity] = useState('all');
  const [violationFilterPayment, setViolationFilterPayment] = useState('all');
  const [accidentCurrentPage, setAccidentCurrentPage] = useState(1);
  
  const [isAccidentModalOpen, setIsAccidentModalOpen] = useState(false);
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
  const [isAccidentDetailsModalOpen, setIsAccidentDetailsModalOpen] = useState(false);
  const [selectedAccident, setSelectedAccident] = useState(null);

  useEffect(() => {
    dispatch(fetchMaintenance());
    dispatch(fetchVehicles());
    dispatch(fetchDrivers());
    dispatch(fetchUpcomingMaintenance(30));
    dispatch(fetchOverdueMaintenance());
    dispatch(fetchAccidents());
    dispatch(fetchViolations());
    dispatch(fetchAccidentsStats());
    loadStats();
  }, [dispatch]);

  const loadStats = async () => {
    const result = await dispatch(fetchMaintenanceStats({}));
    if (result.payload) {
      setStats(result.payload);
    }
  };

  // ==================== دوال الصيانة ====================
  const handleAddMaintenance = () => {
    setSelectedMaintenance(null);
    setIsModalOpen(true);
  };

  const handleEditMaintenance = (maint) => {
    setSelectedMaintenance(maint);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (maint) => {
    setMaintenanceToDelete(maint);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!maintenanceToDelete) return;
    setDeleteLoading(true);
    try {
      await dispatch(removeMaintenance(maintenanceToDelete.id)).unwrap();
      toast.success('تم حذف سجل الصيانة بنجاح');
      setIsDeleteModalOpen(false);
      setMaintenanceToDelete(null);
      loadStats();
    } catch (error) {
      toast.error('فشل حذف سجل الصيانة');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleViewDetails = (maint) => {
    setSelectedMaintenance(maint);
    setIsDetailsModalOpen(true);
  };

  const handleSaveMaintenance = async (maintenanceData) => {
    try {
      if (selectedMaintenance) {
        await dispatch(modifyMaintenance({ id: selectedMaintenance.id, data: maintenanceData })).unwrap();
        toast.success('تم تحديث سجل الصيانة بنجاح');
      } else {
        await dispatch(createMaintenance(maintenanceData)).unwrap();
        toast.success('تم إضافة سجل الصيانة بنجاح');
      }
      setIsModalOpen(false);
      loadStats();
      dispatch(fetchUpcomingMaintenance(30));
      dispatch(fetchOverdueMaintenance());
    } catch (error) {
      toast.error('فشل حفظ سجل الصيانة');
    }
  };

  // ==================== دوال الحوادث ====================
  const handleAddAccident = () => {
    setSelectedAccident(null);
    setIsAccidentModalOpen(true);
  };

  const handleAddViolation = () => {
    setSelectedAccident(null);
    setIsViolationModalOpen(true);
  };

  const handleEditAccident = (accident) => {
    setSelectedAccident(accident);
    setIsAccidentModalOpen(true);
  };

  const handleEditViolation = (violation) => {
    setSelectedAccident(violation);
    setIsViolationModalOpen(true);
  };

  const handleViewAccident = (accident) => {
    setSelectedAccident(accident);
    setIsAccidentDetailsModalOpen(true);
  };

  const handleDeleteAccident = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الحادث؟')) {
      try {
        await dispatch(deleteAccident(id)).unwrap();
        toast.success('تم حذف الحادث بنجاح');
      } catch (error) {
        toast.error(error || 'فشل في حذف الحادث');
      }
    }
  };

  const handleDeleteViolation = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذه المخالفة؟')) {
      try {
        await dispatch(deleteViolation(id)).unwrap();
        toast.success('تم حذف المخالفة بنجاح');
      } catch (error) {
        toast.error(error || 'فشل في حذف المخالفة');
      }
    }
  };

  const handlePayViolation = async (violation) => {
    if (window.confirm(`هل تريد تسجيل دفع المخالفة بمبلغ ${formatCurrency(violation.fine_amount)}؟`)) {
      try {
        await dispatch(payViolation({ id: violation.id, data: {} })).unwrap();
        toast.success('تم تسجيل الدفع بنجاح');
        dispatch(fetchViolations());
      } catch (error) {
        toast.error(error || 'فشل في تسجيل الدفع');
      }
    }
  };

  // ==================== التسميات والألوان ====================
  const typeLabels = {
    oil_change: 'تغيير زيت',
    tire_change: 'تغيير إطارات',
    brake_service: 'صيانة فرامل',
    engine_repair: 'إصلاح محرك',
    transmission: 'ناقل حركة',
    electrical: 'كهربائية',
    ac_service: 'صيانة مكيف',
    general_checkup: 'فحص عام',
    other: 'أخرى'
  };

  const statusLabels = {
    completed: 'مكتملة',
    pending: 'قيد الانتظار',
    in_progress: 'قيد التنفيذ'
  };

  const statusColors = {
    completed: 'bg-green-100 text-green-800',
    pending: 'bg-yellow-100 text-yellow-800',
    in_progress: 'bg-blue-100 text-blue-800'
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'minor': return 'bg-yellow-100 text-yellow-700';
      case 'moderate': return 'bg-orange-100 text-orange-700';
      case 'major': return 'bg-red-100 text-red-700';
      case 'fatal': return 'bg-red-200 text-red-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getSeverityText = (severity) => {
    switch (severity) {
      case 'minor': return 'بسيط';
      case 'moderate': return 'متوسط';
      case 'major': return 'خطير';
      case 'fatal': return 'قاتل';
      default: return severity;
    }
  };

  const getAccidentStatusColor = (status) => {
    switch (status) {
      case 'reported': return 'bg-blue-100 text-blue-700';
      case 'investigating': return 'bg-yellow-100 text-yellow-700';
      case 'claim_submitted': return 'bg-purple-100 text-purple-700';
      case 'resolved': return 'bg-green-100 text-green-700';
      case 'closed': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getAccidentStatusText = (status) => {
    switch (status) {
      case 'reported': return 'مُبلغ';
      case 'investigating': return 'قيد التحقيق';
      case 'claim_submitted': return 'مطالبة مقدمة';
      case 'resolved': return 'تم الحل';
      case 'closed': return 'مغلق';
      default: return status;
    }
  };

  // ==================== الفلترة ====================
  const filteredMaintenance = useMemo(() => {
    return maintenance.filter(maint => {
      const matchesSearch = 
        maint.maintenance_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        maint.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        maint.plate_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        maint.service_provider?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesType = filterType === 'all' || maint.maintenance_type === filterType;
      const matchesStatus = filterStatus === 'all' || maint.status === filterStatus;
      
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [maintenance, searchQuery, filterType, filterStatus]);

  const filteredAccidents = useMemo(() => {
    return accidents.filter(accident => {
      const matchesSearch = 
        accident.driver_name?.toLowerCase().includes(accidentSearchQuery.toLowerCase()) ||
        accident.plate_number?.toLowerCase().includes(accidentSearchQuery.toLowerCase()) ||
        accident.location?.toLowerCase().includes(accidentSearchQuery.toLowerCase());
      const matchesStatus = accidentFilterStatus === 'all' || accident.status === accidentFilterStatus;
      const matchesSeverity = accidentFilterSeverity === 'all' || accident.severity === accidentFilterSeverity;
      return matchesSearch && matchesStatus && matchesSeverity;
    });
  }, [accidents, accidentSearchQuery, accidentFilterStatus, accidentFilterSeverity]);

  const filteredViolations = useMemo(() => {
    return violations.filter(violation => {
      const matchesSearch = 
        violation.driver_name?.toLowerCase().includes(accidentSearchQuery.toLowerCase()) ||
        violation.plate_number?.toLowerCase().includes(accidentSearchQuery.toLowerCase()) ||
        violation.violation_type?.toLowerCase().includes(accidentSearchQuery.toLowerCase());
      const matchesPayment = violationFilterPayment === 'all' || violation.payment_status === violationFilterPayment;
      return matchesSearch && matchesPayment;
    });
  }, [violations, accidentSearchQuery, violationFilterPayment]);

  // Pagination
  const totalPages = Math.ceil(filteredMaintenance.length / itemsPerPage);
  const paginatedMaintenance = filteredMaintenance.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const accidentData = activeAccidentTab === 'accidents' ? filteredAccidents : filteredViolations;
  const accidentTotalPages = Math.ceil(accidentData.length / itemsPerPage);
  const paginatedAccidentData = accidentData.slice(
    (accidentCurrentPage - 1) * itemsPerPage,
    accidentCurrentPage * itemsPerPage
  );

  const totalCost = filteredMaintenance.reduce((sum, maint) => sum + parseFloat(maint.cost || 0), 0);

  // تصدير البيانات
  const getExportData = () => {
    return filteredMaintenance.map(m => ({
      'رقم الصيانة': m.maintenance_number,
      'المركبة': m.plate_number,
      'النوع': typeLabels[m.maintenance_type],
      'التكلفة': m.cost,
      'التاريخ': m.maintenance_date,
      'الصيانة القادمة': m.next_maintenance_date || '-',
      'الحالة': statusLabels[m.status],
      'مزود الخدمة': m.service_provider || '-',
    }));
  };

  const handleExportCSV = () => {
    exportToCSV(getExportData(), 'maintenance');
    toast.success('تم تصدير البيانات بنجاح (CSV)');
  };

  const handleExportExcel = () => {
    exportToExcel(getExportData(), 'maintenance', 'الصيانة');
    toast.success('تم تصدير البيانات بنجاح (Excel)');
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">الصيانة والحوادث</h1>
          <p className="text-gray-600 mt-1">إدارة صيانة المركبات والحوادث والمخالفات</p>
        </div>
      </div>

      {/* التبويبات الرئيسية */}
      <div className="flex gap-2 mb-6 border-b">
        <button
          onClick={() => setActiveMainTab('maintenance')}
          className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
            activeMainTab === 'maintenance'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FiTool />
          الصيانة ({maintenance.length})
        </button>
        <button
          onClick={() => setActiveMainTab('accidents')}
          className={`px-6 py-3 font-medium transition-colors flex items-center gap-2 ${
            activeMainTab === 'accidents'
              ? 'text-red-600 border-b-2 border-red-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FiAlertTriangle />
          الحوادث والمخالفات ({accidents.length + violations.length})
        </button>
      </div>

      {/* ==================== قسم الصيانة ==================== */}
      {activeMainTab === 'maintenance' && (
        <>
          {/* أزرار التصدير والإضافة */}
          <div className="flex justify-end gap-2 mb-6">
            <button
              onClick={handleExportCSV}
              className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <FiDownload /> CSV
            </button>
            <button
              onClick={handleExportExcel}
              className="px-4 py-3 border border-green-500 text-green-600 rounded-lg hover:bg-green-50 flex items-center gap-2"
            >
              <FiDownload /> Excel
            </button>
            <button
              onClick={handleAddMaintenance}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg"
            >
              <FiPlus /> إضافة صيانة
            </button>
          </div>

          {/* Alerts */}
          {(upcoming.length > 0 || overdue.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {overdue.length > 0 && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
                  <div className="flex items-center gap-3">
                    <FiAlertCircle className="text-red-600 text-2xl" />
                    <div>
                      <p className="font-bold text-red-800">صيانات متأخرة</p>
                      <p className="text-sm text-red-600">{overdue.length} مركبة تحتاج صيانة فورية</p>
                    </div>
                  </div>
                </div>
              )}
              
              {upcoming.length > 0 && (
                <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-lg">
                  <div className="flex items-center gap-3">
                    <FiClock className="text-orange-600 text-2xl" />
                    <div>
                      <p className="font-bold text-orange-800">صيانات قادمة</p>
                      <p className="text-sm text-orange-600">{upcoming.length} مركبة تحتاج صيانة خلال 30 يوم</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm">إجمالي التكاليف</p>
                    <p className="text-3xl font-bold mt-2">{stats.totalCost?.toLocaleString()} ر.س</p>
                  </div>
                  <FiTool className="text-5xl text-blue-200 opacity-50" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                <p className="text-gray-600 text-sm">عدد الصيانات</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalCount}</p>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                <p className="text-gray-600 text-sm">متوسط التكلفة</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">
                  {stats.totalCount > 0 ? (stats.totalCost / stats.totalCount).toFixed(0) : 0} ر.س
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                <p className="text-gray-600 text-sm">أكثر نوع</p>
                <p className="text-xl font-bold text-gray-800 mt-2">
                  {stats.byType?.[0] ? typeLabels[stats.byType[0].maintenance_type] : '-'}
                </p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="بحث برقم الصيانة، الوصف، المركبة..."
                  value={searchQuery}
                  onChange={(e) => dispatch(setSearchQuery(e.target.value))}
                  className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="relative">
                <FiFilter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={filterType}
                  onChange={(e) => dispatch(setFilterType(e.target.value))}
                  className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                >
                  <option value="all">جميع الأنواع</option>
                  {Object.entries(typeLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4">
                <select
                  value={filterStatus}
                  onChange={(e) => dispatch(setFilterStatus(e.target.value))}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">جميع الحالات</option>
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>

                <button
                  onClick={() => dispatch(clearFilters())}
                  className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  مسح
                </button>
              </div>
            </div>
          </div>

          {/* Maintenance Table */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredMaintenance.length === 0 ? (
            <EmptyState
              icon={FiTool}
              title="لا توجد سجلات صيانة"
              description="ابدأ بإضافة أول سجل صيانة"
              actionLabel="إضافة صيانة"
              onAction={handleAddMaintenance}
            />
          ) : (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">رقم الصيانة</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">المركبة</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">التكلفة</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">الصيانة القادمة</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paginatedMaintenance.map((maint) => (
                      <tr key={maint.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-medium text-gray-900">{maint.maintenance_number}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{maint.plate_number}</p>
                            <p className="text-xs text-gray-500">{maint.make} {maint.model}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                            {typeLabels[maint.maintenance_type]}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-bold text-blue-600">{parseFloat(maint.cost).toLocaleString()} ر.س</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(maint.maintenance_date).toLocaleDateString('ar-SA')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {maint.next_maintenance_date ? new Date(maint.next_maintenance_date).toLocaleDateString('ar-SA') : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 text-xs font-medium rounded-full ${statusColors[maint.status]}`}>
                            {statusLabels[maint.status]}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleViewDetails(maint)} className="text-blue-600 hover:text-blue-800" title="عرض">
                              <FiEye size={18} />
                            </button>
                            <button onClick={() => handleEditMaintenance(maint)} className="text-yellow-600 hover:text-yellow-800" title="تعديل">
                              <FiEdit2 size={18} />
                            </button>
                            <button onClick={() => handleDeleteClick(maint)} className="text-red-600 hover:text-red-800" title="حذف">
                              <FiTrash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                    <tr>
                      <td colSpan="3" className="px-6 py-4 text-right font-bold text-gray-700">الإجمالي:</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-lg font-bold text-blue-600">{totalCost.toLocaleString()} ر.س</span>
                      </td>
                      <td colSpan="4"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-6">
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            </div>
          )}
        </>
      )}

      {/* ==================== قسم الحوادث والمخالفات ==================== */}
      {activeMainTab === 'accidents' && (
        <>
          {/* إحصائيات الحوادث */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">إجمالي الحوادث</p>
                  <p className="text-2xl font-bold">{accidentsStats?.total_accidents || 0}</p>
                </div>
                <FiAlertTriangle className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">المخالفات</p>
                  <p className="text-2xl font-bold">{accidentsStats?.total_violations || 0}</p>
                </div>
                <FiFileText className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">غرامات غير مدفوعة</p>
                  <p className="text-2xl font-bold">{accidentsStats?.unpaid_violations || 0}</p>
                </div>
                <FiDollarSign className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">إجمالي الغرامات</p>
                  <p className="text-2xl font-bold">{formatCurrency(accidentsStats?.total_fines || 0)}</p>
                </div>
                <FiDollarSign className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">مطالبات تأمين</p>
                  <p className="text-2xl font-bold">{accidentsStats?.total_claims || 0}</p>
                </div>
                <FiFileText className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">تعويضات مستلمة</p>
                  <p className="text-2xl font-bold">{formatCurrency(accidentsStats?.total_paid || 0)}</p>
                </div>
                <FiDollarSign className="w-8 h-8 opacity-80" />
              </div>
            </motion.div>
          </div>

          {/* تبويبات الحوادث والمخالفات */}
          <div className="flex gap-2 border-b mb-6">
            <button
              onClick={() => { setActiveAccidentTab('accidents'); setAccidentCurrentPage(1); }}
              className={`px-6 py-3 font-medium transition-colors ${
                activeAccidentTab === 'accidents' ? 'text-red-600 border-b-2 border-red-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <FiAlertTriangle className="inline-block ml-2" />
              الحوادث ({accidents.length})
            </button>
            <button
              onClick={() => { setActiveAccidentTab('violations'); setAccidentCurrentPage(1); }}
              className={`px-6 py-3 font-medium transition-colors ${
                activeAccidentTab === 'violations' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <FiFileText className="inline-block ml-2" />
              المخالفات ({violations.length})
            </button>
          </div>

          {/* شريط الأدوات */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4 justify-between">
              <div className="flex flex-1 gap-4">
                <div className="relative flex-1 max-w-md">
                  <FiSearch className="absolute right-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    placeholder="بحث..."
                    value={accidentSearchQuery}
                    onChange={(e) => setAccidentSearchQuery(e.target.value)}
                    className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg"
                  />
                </div>

                {activeAccidentTab === 'accidents' ? (
                  <>
                    <select value={accidentFilterStatus} onChange={(e) => setAccidentFilterStatus(e.target.value)}
                      className="px-4 py-3 border border-gray-300 rounded-lg w-40">
                      <option value="all">جميع الحالات</option>
                      <option value="reported">مُبلغ</option>
                      <option value="investigating">قيد التحقيق</option>
                      <option value="claim_submitted">مطالبة مقدمة</option>
                      <option value="resolved">تم الحل</option>
                      <option value="closed">مغلق</option>
                    </select>
                    <select value={accidentFilterSeverity} onChange={(e) => setAccidentFilterSeverity(e.target.value)}
                      className="px-4 py-3 border border-gray-300 rounded-lg w-40">
                      <option value="all">جميع الخطورة</option>
                      <option value="minor">بسيط</option>
                      <option value="moderate">متوسط</option>
                      <option value="major">خطير</option>
                      <option value="fatal">قاتل</option>
                    </select>
                  </>
                ) : (
                  <select value={violationFilterPayment} onChange={(e) => setViolationFilterPayment(e.target.value)}
                    className="px-4 py-3 border border-gray-300 rounded-lg w-40">
                    <option value="all">جميع الحالات</option>
                    <option value="unpaid">غير مدفوع</option>
                    <option value="paid">مدفوع</option>
                  </select>
                )}
              </div>

              <button
                onClick={activeAccidentTab === 'accidents' ? handleAddAccident : handleAddViolation}
                className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 flex items-center gap-2"
              >
                <FiPlus />
                {activeAccidentTab === 'accidents' ? 'تسجيل حادث' : 'تسجيل مخالفة'}
              </button>
            </div>
          </div>

          {/* جدول الحوادث */}
          {activeAccidentTab === 'accidents' && (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {paginatedAccidentData.length === 0 ? (
                <EmptyState icon={FiAlertTriangle} title="لا توجد حوادث" description="لم يتم تسجيل أي حوادث بعد"
                  actionLabel="تسجيل حادث" onAction={handleAddAccident} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">التاريخ</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">السائق</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المركبة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الموقع</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الخطورة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الأضرار</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الحالة</th>
                        <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {paginatedAccidentData.map((accident) => (
                        <motion.tr key={accident.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FiCalendar className="text-gray-400" />
                              <span>{formatDate(accident.accident_date)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FiUser className="text-gray-400" />
                              <span>{accident.driver_name || '-'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FiTruck className="text-gray-400" />
                              <div>
                                <p className="font-medium">{accident.vehicle_make} {accident.vehicle_model}</p>
                                <p className="text-xs text-gray-500">{accident.plate_number}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FiMapPin className="text-gray-400" />
                              <span className="truncate max-w-[150px]">{accident.location || '-'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(accident.severity)}`}>
                              {getSeverityText(accident.severity)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-red-600">
                            {formatCurrency(accident.estimated_damage || 0)}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccidentStatusColor(accident.status)}`}>
                              {getAccidentStatusText(accident.status)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => handleViewAccident(accident)} className="p-2 hover:bg-blue-50 rounded text-blue-600" title="عرض">
                                <FiEye className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleEditAccident(accident)} className="p-2 hover:bg-green-50 rounded text-green-600" title="تعديل">
                                <FiEdit2 className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteAccident(accident.id)} className="p-2 hover:bg-red-50 rounded text-red-600" title="حذف">
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* جدول المخالفات */}
          {activeAccidentTab === 'violations' && (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {paginatedAccidentData.length === 0 ? (
                <EmptyState icon={FiFileText} title="لا توجد مخالفات" description="لم يتم تسجيل أي مخالفات بعد"
                  actionLabel="تسجيل مخالفة" onAction={handleAddViolation} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">التاريخ</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">السائق</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المركبة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">نوع المخالفة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الغرامة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">النقاط</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الحالة</th>
                        <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {paginatedAccidentData.map((violation) => (
                        <motion.tr key={violation.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-gray-50">
                          <td className="px-4 py-3">{formatDate(violation.violation_date)}</td>
                          <td className="px-4 py-3">{violation.driver_name || '-'}</td>
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium">{violation.vehicle_make} {violation.vehicle_model}</p>
                              <p className="text-xs text-gray-500">{violation.plate_number}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3">{violation.violation_type}</td>
                          <td className="px-4 py-3 font-medium text-red-600">{formatCurrency(violation.fine_amount)}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">{violation.points || 0} نقطة</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              violation.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {violation.payment_status === 'paid' ? 'مدفوع' : 'غير مدفوع'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-1">
                              {violation.payment_status !== 'paid' && (
                                <button onClick={() => handlePayViolation(violation)} className="p-2 hover:bg-green-50 rounded text-green-600" title="دفع">
                                  <FiDollarSign className="w-4 h-4" />
                                </button>
                              )}
                              <button onClick={() => handleEditViolation(violation)} className="p-2 hover:bg-blue-50 rounded text-blue-600" title="تعديل">
                                <FiEdit2 className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteViolation(violation.id)} className="p-2 hover:bg-red-50 rounded text-red-600" title="حذف">
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {accidentTotalPages > 1 && (
            <div className="mt-6">
              <Pagination currentPage={accidentCurrentPage} totalPages={accidentTotalPages} onPageChange={setAccidentCurrentPage} />
            </div>
          )}
        </>
      )}


      {/* ==================== Modals ==================== */}
      {isModalOpen && (
        <MaintenanceModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveMaintenance}
          maintenance={selectedMaintenance}
          vehicles={vehicles}
        />
      )}

      {isDetailsModalOpen && selectedMaintenance && (
        <MaintenanceDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          maintenance={selectedMaintenance}
        />
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => { setIsDeleteModalOpen(false); setMaintenanceToDelete(null); }}
        onConfirm={handleConfirmDelete}
        title="حذف سجل الصيانة"
        message={`هل أنت متأكد من حذف سجل الصيانة "${maintenanceToDelete?.maintenance_number}"؟`}
        confirmText="حذف"
        type="danger"
        loading={deleteLoading}
      />

      <AccidentModal
        isOpen={isAccidentModalOpen}
        onClose={() => setIsAccidentModalOpen(false)}
        accident={selectedAccident}
        drivers={drivers}
        vehicles={vehicles}
      />

      <ViolationModal
        isOpen={isViolationModalOpen}
        onClose={() => setIsViolationModalOpen(false)}
        violation={selectedAccident}
        drivers={drivers}
        vehicles={vehicles}
      />

      <AccidentDetailsModal
        isOpen={isAccidentDetailsModalOpen}
        onClose={() => setIsAccidentDetailsModalOpen(false)}
        accidentId={selectedAccident?.id}
      />
    </div>
  );
};

export default Maintenance;
