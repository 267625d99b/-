import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiAlertTriangle, FiPlus, FiSearch, FiFilter, FiDownload,
  FiEdit2, FiTrash2, FiEye, FiDollarSign, FiFileText,
  FiTruck, FiUser, FiCalendar, FiMapPin, FiCamera, FiRefreshCw
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import {
  fetchAccidents, fetchViolations, fetchAccidentsStats,
  deleteAccident, deleteViolation, payViolation
} from '../store/slices/accidentsSlice';
import { fetchDrivers } from '../store/slices/driversSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import AccidentModal from '../components/Accidents/AccidentModal';
import ViolationModal from '../components/Accidents/ViolationModal';
import AccidentDetailsModal from '../components/Accidents/AccidentDetailsModal';
import ConfirmModal from '../components/common/ConfirmModal';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import { formatCurrency, formatDate } from '../utils/formatters';

const Accidents = () => {
  const dispatch = useDispatch();
  const { accidents, violations, stats, loading } = useSelector(state => state.accidents);
  const { drivers } = useSelector(state => state.drivers);
  const { vehicles } = useSelector(state => state.vehicles);

  const [activeTab, setActiveTab] = useState('accidents');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterPayment, setFilterPayment] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  
  const [isAccidentModalOpen, setIsAccidentModalOpen] = useState(false);
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteAccidentModalOpen, setIsDeleteAccidentModalOpen] = useState(false);
  const [isDeleteViolationModalOpen, setIsDeleteViolationModalOpen] = useState(false);
  const [isPayViolationModalOpen, setIsPayViolationModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [violationToPay, setViolationToPay] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchAccidents());
    dispatch(fetchViolations());
    dispatch(fetchAccidentsStats());
    dispatch(fetchDrivers());
    dispatch(fetchVehicles());
  }, [dispatch]);

  // فلترة الحوادث
  const filteredAccidents = useMemo(() => {
    return accidents.filter(accident => {
      const matchesSearch = 
        accident.driver_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        accident.plate_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        accident.location?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || accident.status === filterStatus;
      const matchesSeverity = filterSeverity === 'all' || accident.severity === filterSeverity;
      return matchesSearch && matchesStatus && matchesSeverity;
    });
  }, [accidents, searchQuery, filterStatus, filterSeverity]);

  // فلترة المخالفات
  const filteredViolations = useMemo(() => {
    return violations.filter(violation => {
      const matchesSearch = 
        violation.driver_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        violation.plate_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        violation.violation_type?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPayment = filterPayment === 'all' || violation.payment_status === filterPayment;
      return matchesSearch && matchesPayment;
    });
  }, [violations, searchQuery, filterPayment]);

  const currentData = activeTab === 'accidents' ? filteredAccidents : filteredViolations;
  const totalPages = Math.ceil(currentData.length / itemsPerPage);
  const paginatedData = currentData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleAddAccident = () => {
    setSelectedItem(null);
    setIsAccidentModalOpen(true);
  };

  const handleAddViolation = () => {
    setSelectedItem(null);
    setIsViolationModalOpen(true);
  };

  const handleEditAccident = (accident) => {
    setSelectedItem(accident);
    setIsAccidentModalOpen(true);
  };

  const handleEditViolation = (violation) => {
    setSelectedItem(violation);
    setIsViolationModalOpen(true);
  };

  const handleViewAccident = (accident) => {
    setSelectedItem(accident);
    setIsDetailsModalOpen(true);
  };

  // فتح modal تأكيد حذف الحادث
  const handleDeleteAccidentClick = (accident) => {
    setItemToDelete(accident);
    setIsDeleteAccidentModalOpen(true);
  };

  // تأكيد حذف الحادث
  const handleConfirmDeleteAccident = async () => {
    if (!itemToDelete) return;
    setDeleteLoading(true);
    try {
      await dispatch(deleteAccident(itemToDelete.id)).unwrap();
      toast.success('تم حذف الحادث بنجاح');
      setIsDeleteAccidentModalOpen(false);
      setItemToDelete(null);
    } catch (error) {
      toast.error(error || 'فشل في حذف الحادث');
    } finally {
      setDeleteLoading(false);
    }
  };

  // فتح modal تأكيد حذف المخالفة
  const handleDeleteViolationClick = (violation) => {
    setItemToDelete(violation);
    setIsDeleteViolationModalOpen(true);
  };

  // تأكيد حذف المخالفة
  const handleConfirmDeleteViolation = async () => {
    if (!itemToDelete) return;
    setDeleteLoading(true);
    try {
      await dispatch(deleteViolation(itemToDelete.id)).unwrap();
      toast.success('تم حذف المخالفة بنجاح');
      setIsDeleteViolationModalOpen(false);
      setItemToDelete(null);
    } catch (error) {
      toast.error(error || 'فشل في حذف المخالفة');
    } finally {
      setDeleteLoading(false);
    }
  };

  // فتح modal تأكيد دفع المخالفة
  const handlePayViolationClick = (violation) => {
    setViolationToPay(violation);
    setIsPayViolationModalOpen(true);
  };

  // تأكيد دفع المخالفة
  const handleConfirmPayViolation = async () => {
    if (!violationToPay) return;
    setPayLoading(true);
    try {
      await dispatch(payViolation({ id: violationToPay.id, data: {} })).unwrap();
      toast.success('تم تسجيل الدفع بنجاح');
      setIsPayViolationModalOpen(false);
      setViolationToPay(null);
      dispatch(fetchViolations());
    } catch (error) {
      toast.error(error || 'فشل في تسجيل الدفع');
    } finally {
      setPayLoading(false);
    }
  };

  // تحديث البيانات
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchAccidents()).unwrap(),
        dispatch(fetchViolations()).unwrap(),
        dispatch(fetchAccidentsStats()).unwrap(),
      ]);
      toast.success('تم تحديث البيانات');
    } catch (error) {
      toast.error('حدث خطأ أثناء تحديث البيانات');
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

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

  const getStatusColor = (status) => {
    switch (status) {
      case 'reported': return 'bg-blue-100 text-blue-700';
      case 'investigating': return 'bg-yellow-100 text-yellow-700';
      case 'claim_submitted': return 'bg-purple-100 text-purple-700';
      case 'resolved': return 'bg-green-100 text-green-700';
      case 'closed': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'reported': return 'مُبلغ';
      case 'investigating': return 'قيد التحقيق';
      case 'claim_submitted': return 'مطالبة مقدمة';
      case 'resolved': return 'تم الحل';
      case 'closed': return 'مغلق';
      default: return status;
    }
  };

 
 return (
    <div className="space-y-6">
      {/* الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">إجمالي الحوادث</p>
              <p className="text-2xl font-bold">{stats?.total_accidents || 0}</p>
            </div>
            <FiAlertTriangle className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">المخالفات</p>
              <p className="text-2xl font-bold">{stats?.total_violations || 0}</p>
            </div>
            <FiFileText className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">غرامات غير مدفوعة</p>
              <p className="text-2xl font-bold">{stats?.unpaid_violations || 0}</p>
            </div>
            <FiDollarSign className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">إجمالي الغرامات</p>
              <p className="text-2xl font-bold">{formatCurrency(stats?.total_fines || 0)}</p>
            </div>
            <FiDollarSign className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">مطالبات تأمين</p>
              <p className="text-2xl font-bold">{stats?.total_claims || 0}</p>
            </div>
            <FiFileText className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">تعويضات مستلمة</p>
              <p className="text-2xl font-bold">{formatCurrency(stats?.total_paid || 0)}</p>
            </div>
            <FiDollarSign className="w-8 h-8 opacity-80" />
          </div>
        </motion.div>
      </div>

      {/* التبويبات */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => { setActiveTab('accidents'); setCurrentPage(1); }}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'accidents'
              ? 'text-red-600 border-b-2 border-red-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FiAlertTriangle className="inline-block ml-2" />
          الحوادث ({accidents.length})
        </button>
        <button
          onClick={() => { setActiveTab('violations'); setCurrentPage(1); }}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'violations'
              ? 'text-orange-600 border-b-2 border-orange-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FiFileText className="inline-block ml-2" />
          المخالفات ({violations.length})
        </button>
      </div>

      {/* شريط الأدوات */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex flex-1 gap-4">
            <div className="relative flex-1 max-w-md">
              <FiSearch className="absolute right-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="بحث..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pr-10"
              />
            </div>

            {activeTab === 'accidents' ? (
              <>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="input-field w-40"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="reported">مُبلغ</option>
                  <option value="investigating">قيد التحقيق</option>
                  <option value="claim_submitted">مطالبة مقدمة</option>
                  <option value="resolved">تم الحل</option>
                  <option value="closed">مغلق</option>
                </select>
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="input-field w-40"
                >
                  <option value="all">جميع الخطورة</option>
                  <option value="minor">بسيط</option>
                  <option value="moderate">متوسط</option>
                  <option value="major">خطير</option>
                  <option value="fatal">قاتل</option>
                </select>
              </>
            ) : (
              <select
                value={filterPayment}
                onChange={(e) => setFilterPayment(e.target.value)}
                className="input-field w-40"
              >
                <option value="all">جميع الحالات</option>
                <option value="unpaid">غير مدفوع</option>
                <option value="paid">مدفوع</option>
              </select>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="btn-secondary flex items-center gap-2"
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'جاري التحديث...' : 'تحديث'}
            </button>
            <button
              onClick={activeTab === 'accidents' ? handleAddAccident : handleAddViolation}
              className="btn-primary flex items-center gap-2"
            >
              <FiPlus />
              {activeTab === 'accidents' ? 'تسجيل حادث' : 'تسجيل مخالفة'}
            </button>
          </div>
        </div>
      </div>


      {/* قائمة الحوادث */}
      {activeTab === 'accidents' && (
        <div className="card">
          {paginatedData.length === 0 ? (
            <EmptyState
              icon={FiAlertTriangle}
              title="لا توجد حوادث"
              description="لم يتم تسجيل أي حوادث بعد"
              action={{ label: 'تسجيل حادث', onClick: handleAddAccident }}
            />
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
                  {paginatedData.map((accident) => (
                    <motion.tr
                      key={accident.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-50"
                    >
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
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(accident.status)}`}>
                          {getStatusText(accident.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleViewAccident(accident)}
                            className="p-2 hover:bg-blue-50 rounded text-blue-600"
                            title="عرض التفاصيل"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditAccident(accident)}
                            className="p-2 hover:bg-green-50 rounded text-green-600"
                            title="تعديل"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteAccidentClick(accident)}
                            className="p-2 hover:bg-red-50 rounded text-red-600"
                            title="حذف"
                          >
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

      {/* قائمة المخالفات */}
      {activeTab === 'violations' && (
        <div className="card">
          {paginatedData.length === 0 ? (
            <EmptyState
              icon={FiFileText}
              title="لا توجد مخالفات"
              description="لم يتم تسجيل أي مخالفات بعد"
              action={{ label: 'تسجيل مخالفة', onClick: handleAddViolation }}
            />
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
                  {paginatedData.map((violation) => (
                    <motion.tr
                      key={violation.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-3">{formatDate(violation.violation_date)}</td>
                      <td className="px-4 py-3">{violation.driver_name || '-'}</td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium">{violation.vehicle_make} {violation.vehicle_model}</p>
                          <p className="text-xs text-gray-500">{violation.plate_number}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">{violation.violation_type}</td>
                      <td className="px-4 py-3 font-medium text-red-600">
                        {formatCurrency(violation.fine_amount)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">
                          {violation.points || 0} نقطة
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          violation.payment_status === 'paid' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {violation.payment_status === 'paid' ? 'مدفوع' : 'غير مدفوع'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {violation.payment_status !== 'paid' && (
                            <button
                              onClick={() => handlePayViolationClick(violation)}
                              className="p-2 hover:bg-green-50 rounded text-green-600"
                              title="تسجيل الدفع"
                            >
                              <FiDollarSign className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleEditViolation(violation)}
                            className="p-2 hover:bg-blue-50 rounded text-blue-600"
                            title="تعديل"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteViolationClick(violation)}
                            className="p-2 hover:bg-red-50 rounded text-red-600"
                            title="حذف"
                          >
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

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Modals */}
      <AccidentModal
        isOpen={isAccidentModalOpen}
        onClose={() => setIsAccidentModalOpen(false)}
        accident={selectedItem}
        drivers={drivers}
        vehicles={vehicles}
      />

      <ViolationModal
        isOpen={isViolationModalOpen}
        onClose={() => setIsViolationModalOpen(false)}
        violation={selectedItem}
        drivers={drivers}
        vehicles={vehicles}
      />

      <AccidentDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        accidentId={selectedItem?.id}
      />

      {/* Modal تأكيد حذف الحادث */}
      <ConfirmModal
        isOpen={isDeleteAccidentModalOpen}
        onClose={() => {
          setIsDeleteAccidentModalOpen(false);
          setItemToDelete(null);
        }}
        onConfirm={handleConfirmDeleteAccident}
        title="تأكيد حذف الحادث"
        message={`هل أنت متأكد من حذف حادث السائق "${itemToDelete?.driver_name}" بتاريخ ${formatDate(itemToDelete?.accident_date)}؟`}
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
        loading={deleteLoading}
      />

      {/* Modal تأكيد حذف المخالفة */}
      <ConfirmModal
        isOpen={isDeleteViolationModalOpen}
        onClose={() => {
          setIsDeleteViolationModalOpen(false);
          setItemToDelete(null);
        }}
        onConfirm={handleConfirmDeleteViolation}
        title="تأكيد حذف المخالفة"
        message={`هل أنت متأكد من حذف مخالفة "${itemToDelete?.violation_type}" للسائق ${itemToDelete?.driver_name}؟`}
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
        loading={deleteLoading}
      />

      {/* Modal تأكيد دفع المخالفة */}
      <ConfirmModal
        isOpen={isPayViolationModalOpen}
        onClose={() => {
          setIsPayViolationModalOpen(false);
          setViolationToPay(null);
        }}
        onConfirm={handleConfirmPayViolation}
        title="تأكيد دفع المخالفة"
        message={`هل تريد تسجيل دفع المخالفة بمبلغ ${formatCurrency(violationToPay?.fine_amount)}؟`}
        confirmText="تأكيد الدفع"
        cancelText="إلغاء"
        type="info"
        loading={payLoading}
      />
    </div>
  );
};

export default Accidents;