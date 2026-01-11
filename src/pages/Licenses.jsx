import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchLicenses,
  createLicense,
  updateLicense,
  deleteLicense,
  renewLicense,
  fetchLicenseStats,
  setActiveTab,
  setFilters,
  clearFilters
} from '../store/slices/licensesSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import { fetchDrivers } from '../store/slices/driversSlice';
import { 
  FiPlus, FiSearch, FiFilter, FiCreditCard, FiEdit2, FiTrash2, 
  FiEye, FiRefreshCw, FiDownload, FiCalendar, FiAlertTriangle,
  FiClock, FiCheckCircle, FiXCircle, FiTruck, FiUser, FiFileText,
  FiPieChart
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import LicenseModal from '../components/Licenses/LicenseModal';
import LicenseDetailsModal from '../components/Licenses/LicenseDetailsModal';
import RenewLicenseModal from '../components/Licenses/RenewLicenseModal';
import RenewalHistoryModal from '../components/Licenses/RenewalHistoryModal';
import { exportToCSV, exportToExcel } from '../utils/exportUtils';
import { useTheme } from '../contexts/ThemeContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { getLicenseTypeLabel } from '../utils/textFixer';

const Licenses = () => {
  const dispatch = useDispatch();
  const { driverLicenses, vehicleLicenses, activeTab, filters, loading, stats } = useSelector(state => state.licenses);
  const { vehicles } = useSelector(state => state.vehicles);
  const { drivers } = useSelector(state => state.drivers);
  const { currentTheme } = useTheme();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [licenseToDelete, setLicenseToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCharts, setShowCharts] = useState(false);

  useEffect(() => {
    dispatch(fetchLicenses());
    dispatch(fetchVehicles());
    dispatch(fetchDrivers());
    dispatch(fetchLicenseStats());
  }, [dispatch]);

  const handleAddLicense = () => {
    setSelectedLicense(null);
    setIsModalOpen(true);
  };

  const handleEditLicense = (license) => {
    setSelectedLicense(license);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (license, category) => {
    setLicenseToDelete({ ...license, category });
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!licenseToDelete) return;
    setDeleteLoading(true);
    try {
      await dispatch(deleteLicense({ id: licenseToDelete.id, category: licenseToDelete.category })).unwrap();
      toast.success('تم حذف الرخصة بنجاح');
      setIsDeleteModalOpen(false);
      setLicenseToDelete(null);
      dispatch(fetchLicenseStats());
    } catch (error) {
      toast.error('فشل حذف الرخصة');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchLicenses()).unwrap(),
        dispatch(fetchLicenseStats()).unwrap(),
      ]);
      toast.success('تم تحديث البيانات');
    } catch (error) {
      toast.error('حدث خطأ أثناء تحديث البيانات');
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  const handleViewDetails = (license) => {
    setSelectedLicense(license);
    setIsDetailsModalOpen(true);
  };

  const handleRenewLicense = (license) => {
    setSelectedLicense(license);
    setIsRenewModalOpen(true);
  };

  const handleViewHistory = (license) => {
    setSelectedLicense(license);
    setIsHistoryModalOpen(true);
  };

  const handleSaveLicense = async (licenseData) => {
    try {
      if (selectedLicense) {
        await dispatch(updateLicense({ id: selectedLicense.id, data: licenseData })).unwrap();
        toast.success('تم تحديث الرخصة بنجاح');
      } else {
        await dispatch(createLicense(licenseData)).unwrap();
        toast.success('تم إضافة الرخصة بنجاح');
      }
      setIsModalOpen(false);
      dispatch(fetchLicenseStats());
    } catch (error) {
      toast.error(error.message || 'فشل حفظ الرخصة');
    }
  };

  const handleRenew = async (id, renewData) => {
    try {
      await dispatch(renewLicense({ id, data: renewData })).unwrap();
      toast.success('تم تجديد الرخصة بنجاح');
      setIsRenewModalOpen(false);
      dispatch(fetchLicenseStats());
    } catch (error) {
      toast.error(error.message || 'فشل تجديد الرخصة');
    }
  };

  const licenseTypeLabels = {
    private: 'خاصة',
    public: 'عامة',
    heavy: 'نقل ثقيل',
    motorcycle: 'دراجة نارية',
    'قيادة': 'قيادة',
    'استمارة': 'استمارة'
  };

  const statusConfig = {
    active: { label: 'سارية', bgColor: 'bg-green-100', textColor: 'text-green-800', icon: FiCheckCircle },
    warning: { label: 'قريبة من الانتهاء', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800', icon: FiClock },
    urgent: { label: 'عاجل', bgColor: 'bg-orange-100', textColor: 'text-orange-800', icon: FiAlertTriangle },
    expired: { label: 'منتهية', bgColor: 'bg-red-100', textColor: 'text-red-800', icon: FiXCircle }
  };

  const currentLicenses = activeTab === 'driver' ? driverLicenses : vehicleLicenses;
  const currentStats = activeTab === 'driver' ? stats.driver : stats.vehicle;

  const filteredLicenses = currentLicenses.filter(license => {
    const matchesSearch =
      license.license_number?.toLowerCase().includes(filters.search.toLowerCase()) ||
      (activeTab === 'driver' ? license.driver_name?.toLowerCase().includes(filters.search.toLowerCase()) : 
       license.plate_number?.toLowerCase().includes(filters.search.toLowerCase()));
    const matchesStatus = filters.status === 'all' || license.computed_status === filters.status;
    const matchesType = filters.licenseType === 'all' || license.license_type === filters.licenseType;
    return matchesSearch && matchesStatus && (activeTab === 'vehicle' || matchesType);
  });

  // بيانات الرسم البياني
  const chartData = [
    { name: 'سارية', value: currentStats.active || 0, color: '#10B981' },
    { name: 'تحذير', value: currentStats.warning || 0, color: '#F59E0B' },
    { name: 'عاجل', value: currentStats.urgent || 0, color: '#F97316' },
    { name: 'منتهية', value: currentStats.expired || 0, color: '#EF4444' }
  ].filter(d => d.value > 0);

  const getExportData = () => {
    return filteredLicenses.map(l => {
      if (activeTab === 'driver') {
        return {
          'رقم الرخصة': l.license_number,
          'السائق': l.driver_name,
          'الهاتف': l.driver_phone,
          'النوع': licenseTypeLabels[l.license_type] || l.license_type,
          'تاريخ الانتهاء': l.expiry_date,
          'الأيام المتبقية': l.days_until_expiry,
          'الحالة': statusConfig[l.computed_status]?.label || 'غير محدد',
        };
      } else {
        return {
          'رقم الرخصة': l.license_number,
          'المركبة': l.plate_number,
          'الماركة': l.make,
          'الموديل': l.model,
          'تاريخ الإصدار': l.issue_date,
          'تاريخ الانتهاء': l.expiry_date,
          'الأيام المتبقية': l.days_until_expiry,
          'الحالة': statusConfig[l.computed_status]?.label || 'غير محدد',
        };
      }
    });
  };

  const handleExportCSV = () => {
    exportToCSV(getExportData(), `licenses_${activeTab}`);
    toast.success('تم تصدير البيانات بنجاح (CSV)');
  };

  const handleExportExcel = () => {
    exportToExcel(getExportData(), `licenses_${activeTab}`, activeTab === 'driver' ? 'رخص القيادة' : 'رخص المركبات');
    toast.success('تم تصدير البيانات بنجاح (Excel)');
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <FiCreditCard className="text-purple-600" />
            الرخص
          </h1>
          <p className="text-gray-600 mt-1">إدارة رخص القيادة ورخص المركبات (الاستمارات)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowCharts(!showCharts)}
            className={`px-4 py-2.5 border rounded-lg flex items-center gap-2 transition-colors ${
              showCharts ? 'bg-purple-100 border-purple-300 text-purple-700' : 'border-gray-300 hover:bg-gray-50'
            }`}
          >
            <FiPieChart /> الإحصائيات
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
          </button>
          <button onClick={handleExportCSV} className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <FiDownload /> CSV
          </button>
          <button onClick={handleExportExcel} className="px-4 py-2.5 border border-green-500 text-green-600 rounded-lg hover:bg-green-50 flex items-center gap-2">
            <FiDownload /> Excel
          </button>
          <button
            onClick={handleAddLicense}
            className="bg-purple-600 text-white px-6 py-2.5 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-lg"
          >
            <FiPlus /> إضافة رخصة
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-lg mb-6">
        <div className="flex border-b">
          <button
            onClick={() => dispatch(setActiveTab('driver'))}
            className={`flex-1 px-6 py-4 font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'driver'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FiUser /> رخص القيادة ({stats.driver?.total || 0})
          </button>
          <button
            onClick={() => dispatch(setActiveTab('vehicle'))}
            className={`flex-1 px-6 py-4 font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'vehicle'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <FiTruck /> رخص المركبات ({stats.vehicle?.total || 0})
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">إجمالي الرخص</p>
              <p className="text-3xl font-bold mt-1">{currentStats.total || 0}</p>
            </div>
            <FiCreditCard className="text-4xl text-purple-200 opacity-50" />
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-lg border-r-4 border-green-500">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="text-green-500 text-2xl" />
            <div>
              <p className="text-gray-600 text-sm">سارية</p>
              <p className="text-2xl font-bold text-green-600">{currentStats.active || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-lg border-r-4 border-yellow-500">
          <div className="flex items-center gap-3">
            <FiClock className="text-yellow-500 text-2xl" />
            <div>
              <p className="text-gray-600 text-sm">تحذير</p>
              <p className="text-2xl font-bold text-yellow-600">{currentStats.warning || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-lg border-r-4 border-orange-500">
          <div className="flex items-center gap-3">
            <FiAlertTriangle className="text-orange-500 text-2xl" />
            <div>
              <p className="text-gray-600 text-sm">عاجل</p>
              <p className="text-2xl font-bold text-orange-600">{currentStats.urgent || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-lg border-r-4 border-red-500">
          <div className="flex items-center gap-3">
            <FiXCircle className="text-red-500 text-2xl" />
            <div>
              <p className="text-gray-600 text-sm">منتهية</p>
              <p className="text-2xl font-bold text-red-600">{currentStats.expired || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      {showCharts && chartData.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiPieChart className="text-purple-600" />
            توزيع حالات الرخص
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative md:col-span-2">
            <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={activeTab === 'driver' ? 'بحث برقم الرخصة أو اسم السائق...' : 'بحث برقم الرخصة أو رقم المركبة...'}
              value={filters.search}
              onChange={(e) => dispatch(setFilters({ search: e.target.value }))}
              className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <FiFilter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              value={filters.status}
              onChange={(e) => dispatch(setFilters({ status: e.target.value }))}
              className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">سارية</option>
              <option value="warning">تحذير (30 يوم)</option>
              <option value="urgent">عاجل (7 أيام)</option>
              <option value="expired">منتهية</option>
            </select>
          </div>
          <button
            onClick={() => dispatch(clearFilters())}
            className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            مسح الفلاتر
          </button>
        </div>
      </div>

      {/* Licenses Table */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      ) : filteredLicenses.length === 0 ? (
        <EmptyState
          icon={FiCreditCard}
          title="لا توجد رخص"
          description={`ابدأ بإضافة أول ${activeTab === 'driver' ? 'رخصة قيادة' : 'رخصة مركبة'}`}
          actionLabel="إضافة رخصة"
          onAction={handleAddLicense}
        />
      ) : (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">رقم الرخصة</th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">
                    {activeTab === 'driver' ? 'السائق' : 'المركبة'}
                  </th>
                  {activeTab === 'vehicle' && (
                    <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                  )}
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">تاريخ الانتهاء</th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">المتبقي</th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                  <th className="px-6 py-4 text-center text-xs font-medium text-gray-500 uppercase">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredLicenses.map((license) => {
                  const statusInfo = statusConfig[license.computed_status] || statusConfig.active;
                  const StatusIcon = statusInfo.icon;
                  return (
                    <tr key={`${license.license_category}-${license.id}`} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">{license.license_number || '-'}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            activeTab === 'driver' ? 'bg-blue-100' : 'bg-green-100'
                          }`}>
                            {activeTab === 'driver' ? (
                              <FiUser className="text-blue-600" />
                            ) : (
                              <FiTruck className="text-green-600" />
                            )}
                          </div>
                          <div className="text-sm">
                            {activeTab === 'driver' ? (
                              <>
                                <div className="font-medium text-gray-900">{license.driver_name}</div>
                                <div className="text-gray-500">{license.driver_phone}</div>
                              </>
                            ) : (
                              <>
                                <div className="font-medium text-gray-900">{license.plate_number}</div>
                                <div className="text-gray-500">{license.make} {license.model}</div>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                      {activeTab === 'vehicle' && (
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-3 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                            {getLicenseTypeLabel(license.license_type)}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <FiCalendar className="text-gray-400" />
                          {license.expiry_date ? new Date(license.expiry_date).toLocaleDateString('ar-SA') : '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`font-medium ${
                          license.days_until_expiry < 0 ? 'text-red-600' :
                          license.days_until_expiry <= 7 ? 'text-orange-600' :
                          license.days_until_expiry <= 30 ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>
                          {license.days_until_expiry < 0
                            ? `منتهية منذ ${Math.abs(license.days_until_expiry)} يوم`
                            : `${license.days_until_expiry} يوم`
                          }
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full ${statusInfo.bgColor} ${statusInfo.textColor}`}>
                          <StatusIcon size={12} />
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleViewDetails(license)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="عرض التفاصيل"
                          >
                            <FiEye size={18} />
                          </button>
                          <button
                            onClick={() => handleViewHistory(license)}
                            className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="سجل التجديدات"
                          >
                            <FiFileText size={18} />
                          </button>
                          <button
                            onClick={() => handleRenewLicense(license)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="تجديد"
                          >
                            <FiRefreshCw size={18} />
                          </button>
                          <button
                            onClick={() => handleEditLicense(license)}
                            className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                            title="تعديل"
                          >
                            <FiEdit2 size={18} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(license, license.license_category)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="حذف"
                          >
                            <FiTrash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      {isModalOpen && (
        <LicenseModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveLicense}
          license={selectedLicense}
          licenseCategory={activeTab}
          drivers={drivers}
          vehicles={vehicles}
        />
      )}

      {isDetailsModalOpen && selectedLicense && (
        <LicenseDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          license={selectedLicense}
          onEdit={handleEditLicense}
          onRenew={handleRenewLicense}
          onDelete={(id, category) => handleDeleteClick({ id, license_category: category }, category)}
          onViewHistory={() => {
            setIsDetailsModalOpen(false);
            setIsHistoryModalOpen(true);
          }}
        />
      )}

      {isRenewModalOpen && selectedLicense && (
        <RenewLicenseModal
          isOpen={isRenewModalOpen}
          onClose={() => setIsRenewModalOpen(false)}
          onRenew={handleRenew}
          license={selectedLicense}
        />
      )}

      {isHistoryModalOpen && selectedLicense && (
        <RenewalHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          license={selectedLicense}
        />
      )}

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setLicenseToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="تأكيد حذف الرخصة"
        message={`هل أنت متأكد من حذف رخصة ${licenseToDelete?.license_category === 'driver' ? 'السائق' : 'المركبة'} رقم "${licenseToDelete?.license_number}"؟`}
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
        loading={deleteLoading}
      />
    </div>
  );
};

export default Licenses;
