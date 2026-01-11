import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchDrivers, createDriver, modifyDriver, removeDriver, setSearchQuery, setFilterStatus } from '../store/slices/driversSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiPlus, FiSearch, FiEdit2, FiTrash2, FiPhone, FiDownload, FiPrinter,
  FiEye, FiGrid, FiList, FiUsers, FiUserCheck, FiUserX, FiAlertTriangle, FiClock, FiUpload, FiLoader, FiTruck, FiMapPin, FiCalendar, FiRefreshCw
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import DriverModal from '../components/Drivers/DriverModal';
import ImportDriversModal from '../components/Drivers/ImportDriversModal';
import ConfirmModal from '../components/common/ConfirmModal';
import Pagination from '../components/common/Pagination';
import { exportToCSV, exportToJSON, exportToExcel, printData } from '../utils/exportUtils';
import { useTheme } from '../contexts/ThemeContext';

const Drivers = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { drivers, searchQuery, filterStatus, loading } = useSelector((state) => state.drivers);
  const { vehicles } = useSelector((state) => state.vehicles);
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [driverToDelete, setDriverToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [viewMode, setViewMode] = useState('grid');
  const [licenseFilter, setLicenseFilter] = useState('all'); // all, valid, expiring, expired
  const [vehicleFilter, setVehicleFilter] = useState('all'); // all, with_vehicle, without_vehicle, specific vehicle id
  const [ratingFilter, setRatingFilter] = useState('all'); // all, 5, 4, 3, 2, 1, 0

  useEffect(() => {
    dispatch(fetchDrivers()).unwrap().catch((error) => {
      console.error('خطأ في جلب السائقين:', error);
      toast.error('حدث خطأ في جلب بيانات السائقين');
    });
    dispatch(fetchVehicles());
  }, [dispatch]);

  // الحصول على المركبات المخصصة للسائقين
  const getDriverVehicle = (driverId) => {
    return vehicles.find(v => 
      v.assigned_driver == driverId || 
      v.driver_id == driverId ||
      String(v.assigned_driver) === String(driverId) ||
      String(v.driver_id) === String(driverId)
    );
  };

  // حساب الإحصائيات
  const stats = useMemo(() => {
    const today = new Date();
    const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    // حساب السائقين بدون مركبات
    const driversWithoutVehicle = drivers.filter(d => !getDriverVehicle(d.id)).length;

    return {
      total: drivers.length,
      active: drivers.filter(d => d.status === 'active').length,
      inactive: drivers.filter(d => d.status === 'inactive').length,
      suspended: drivers.filter(d => d.status === 'suspended').length,
      withoutVehicle: driversWithoutVehicle,
      expiringLicenses: drivers.filter(d => {
        if (!d.license_expiry && !d.licenseExpiry) return false;
        const expiry = new Date(d.license_expiry || d.licenseExpiry);
        return expiry > today && expiry <= thirtyDaysLater;
      }).length,
      expiredLicenses: drivers.filter(d => {
        if (!d.license_expiry && !d.licenseExpiry) return false;
        const expiry = new Date(d.license_expiry || d.licenseExpiry);
        return expiry <= today;
      }).length,
    };
  }, [drivers, vehicles]);

  const filteredAndSortedDrivers = useMemo(() => {
    const today = new Date();
    const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    let filtered = drivers.filter(driver => {
      // البحث بالاسم، الهاتف، أو الهوية الوطنية
      const matchesSearch = driver.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        driver.phone.includes(searchQuery) ||
        (driver.national_id || '').includes(searchQuery);
      const matchesFilter = filterStatus === 'all' || driver.status === filterStatus;

      // فلتر الرخصة
      let matchesLicense = true;
      if (licenseFilter !== 'all') {
        const expiry = new Date(driver.license_expiry || driver.licenseExpiry);
        if (licenseFilter === 'valid') {
          matchesLicense = expiry > thirtyDaysLater;
        } else if (licenseFilter === 'expiring') {
          matchesLicense = expiry > today && expiry <= thirtyDaysLater;
        } else if (licenseFilter === 'expired') {
          matchesLicense = expiry <= today;
        }
      }

      // فلتر المركبة
      let matchesVehicle = true;
      if (vehicleFilter !== 'all') {
        const driverVehicle = getDriverVehicle(driver.id);
        if (vehicleFilter === 'with_vehicle') {
          matchesVehicle = !!driverVehicle;
        } else if (vehicleFilter === 'without_vehicle') {
          matchesVehicle = !driverVehicle;
        } else {
          // فلتر بمركبة محددة
          matchesVehicle = driverVehicle && String(driverVehicle.id) === String(vehicleFilter);
        }
      }

      // فلتر التقييم
      let matchesRating = true;
      if (ratingFilter !== 'all') {
        const rating = Math.floor(driver.rating || 0);
        matchesRating = rating === parseInt(ratingFilter);
      }

      return matchesSearch && matchesFilter && matchesLicense && matchesVehicle && matchesRating;
    });

    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = (bValue || '').toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [drivers, searchQuery, filterStatus, sortBy, sortOrder, licenseFilter, vehicleFilter, ratingFilter, vehicles]);

  const totalPages = Math.ceil(filteredAndSortedDrivers.length / itemsPerPage);
  const paginatedDrivers = filteredAndSortedDrivers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleAddDriver = () => {
    setSelectedDriver(null);
    setIsModalOpen(true);
  };

  const handleEditDriver = (driver) => {
    setSelectedDriver(driver);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (driver) => {
    setDriverToDelete(driver);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!driverToDelete) return;
    setDeleteLoading(true);
    try {
      await dispatch(removeDriver(driverToDelete.id)).unwrap();
      toast.success('تم حذف السائق بنجاح');
      setIsDeleteModalOpen(false);
      setDriverToDelete(null);
    } catch (error) {
      toast.error('حدث خطأ أثناء حذف السائق');
    } finally {
      setDeleteLoading(false);
    }
  };

  // تحديث البيانات
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchDrivers()).unwrap(),
        dispatch(fetchVehicles()).unwrap(),
      ]);
      toast.success('تم تحديث البيانات');
    } catch (error) {
      toast.error('حدث خطأ أثناء تحديث البيانات');
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  const handleSaveDriver = async (driverData) => {
    try {
      if (selectedDriver) {
        await dispatch(modifyDriver({ id: selectedDriver.id, data: driverData })).unwrap();
        toast.success('تم تحديث بيانات السائق');
      } else {
        await dispatch(createDriver(driverData)).unwrap();
        toast.success('تم إضافة السائق بنجاح');
        dispatch(fetchDrivers());
      }
      setIsModalOpen(false);
    } catch (error) {
      toast.error('حدث خطأ أثناء حفظ البيانات');
    }
  };

  const getLicenseStatus = (driver) => {
    const expiry = new Date(driver.license_expiry || driver.licenseExpiry);
    const today = new Date();
    const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (expiry <= today) return { status: 'expired', color: 'bg-red-100 text-red-700', text: 'منتهية' };
    if (expiry <= thirtyDaysLater) return { status: 'expiring', color: 'bg-orange-100 text-orange-700', text: 'قريبة الانتهاء' };
    return { status: 'valid', color: 'bg-green-100 text-green-700', text: 'سارية' };
  };

  const handleExportCSV = () => {
    const exportData = filteredAndSortedDrivers.map(d => ({
      'الاسم': d.name,
      'الهاتف': d.phone,
      'رقم الهوية': d.national_id || '-',
      'رقم الرخصة': d.license_number || d.licenseNumber,
      'انتهاء الرخصة': d.license_expiry || d.licenseExpiry,
      'الحالة': d.status === 'active' ? 'نشط' : d.status === 'inactive' ? 'غير نشط' : 'موقوف',
      'المركبة': d.vehicle || getDriverVehicle(d.id)?.plate_number || '-',
      'المدينة': d.city || '-',
      'تاريخ الانضمام': d.join_date || '-',
      'التقييم': d.rating,
    }));
    exportToCSV(exportData, 'drivers');
    toast.success('تم تصدير البيانات بنجاح');
  };

  const handleExportExcel = () => {
    const exportData = filteredAndSortedDrivers.map(d => ({
      'الاسم': d.name,
      'الهاتف': d.phone,
      'رقم الهوية': d.national_id || '-',
      'رقم الرخصة': d.license_number || d.licenseNumber || '-',
      'انتهاء الرخصة': d.license_expiry || d.licenseExpiry || '-',
      'الحالة': d.status === 'active' ? 'نشط' : d.status === 'inactive' ? 'غير نشط' : 'موقوف',
      'المركبة': d.vehicle || getDriverVehicle(d.id)?.plate_number || '-',
      'المدينة': d.city || '-',
      'الجنسية': d.nationality || '-',
      'التقييم': d.rating || 0,
      'تاريخ الانضمام': d.join_date || '-',
    }));
    exportToExcel(exportData, 'قائمة_السائقين');
    toast.success('تم تصدير البيانات إلى Excel بنجاح');
  };

  const handleExportJSON = () => {
    exportToJSON(filteredAndSortedDrivers, 'drivers');
    toast.success('تم تصدير البيانات بنجاح');
  };

  const handlePrint = () => {
    const dataForPrint = filteredAndSortedDrivers.map(d => ({
      'الاسم': d.name,
      'الهاتف': d.phone,
      'الحالة': d.status === 'active' ? 'نشط' : 'غير نشط',
      'المركبة': d.vehicle || getDriverVehicle(d.id)?.plate_number || '-',
      'المدينة': d.city || '-',
      'التقييم': d.rating
    }));
    printData(dataForPrint, 'قائمة السائقين');
  };

  const handleImportDrivers = async (driversData) => {
    let successCount = 0;
    let errorCount = 0;

    for (const driverData of driversData) {
      try {
        await dispatch(createDriver({
          name: driverData.name,
          phone: driverData.phone,
          email: driverData.email || '',
          license_number: driverData.license_number || '',
          license_expiry: driverData.license_expiry || null,
          national_id: driverData.national_id || '',
          national_id_expiry: driverData.national_id_expiry || null,
          nationality: driverData.nationality || 'سعودي',
          city: driverData.city || '',
          address: driverData.address || '',
          status: driverData.status || 'active',
          rating: 5,
          join_date: new Date().toISOString().split('T')[0],
        })).unwrap();
        successCount++;
      } catch (error) {
        console.error('Error importing driver:', driverData.name, error);
        errorCount++;
      }
    }

    if (successCount > 0) {
      dispatch(fetchDrivers());
      toast.success(`تم استيراد ${successCount} سائق بنجاح`);
    }
    if (errorCount > 0) {
      toast.warning(`فشل استيراد ${errorCount} سائق`);
    }
  };

  return (
    <div className="space-y-6">
      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">إجمالي السائقين</p>
              <p className="text-3xl font-bold mt-1">{stats.total}</p>
            </div>
            <FiUsers className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">نشط</p>
              <p className="text-3xl font-bold mt-1">{stats.active}</p>
            </div>
            <FiUserCheck className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl p-4 text-white shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">غير نشط</p>
              <p className="text-3xl font-bold mt-1">{stats.inactive}</p>
            </div>
            <FiUserX className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-4 text-white shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">موقوف</p>
              <p className="text-3xl font-bold mt-1">{stats.suspended}</p>
            </div>
            <FiUserX className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
          onClick={() => setVehicleFilter('without_vehicle')}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">بدون مركبة</p>
              <p className="text-3xl font-bold mt-1">{stats.withoutVehicle}</p>
            </div>
            <FiTruck className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
          onClick={() => setLicenseFilter('expiring')}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">رخص قريبة الانتهاء</p>
              <p className="text-3xl font-bold mt-1">{stats.expiringLicenses}</p>
            </div>
            <FiClock className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-br from-red-600 to-red-700 rounded-xl p-4 text-white shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
          onClick={() => setLicenseFilter('expired')}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">رخص منتهية</p>
              <p className="text-3xl font-bold mt-1">{stats.expiredLicenses}</p>
            </div>
            <FiAlertTriangle className="w-10 h-10 opacity-80" />
          </div>
        </motion.div>
      </div>

      {/* العنوان وأزرار التصدير */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">إدارة السائقين</h1>
          <p className="text-gray-600 mt-1">عرض: {filteredAndSortedDrivers.length} سائق</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'جاري التحديث...' : 'تحديث'}
          </button>
          <button onClick={() => setIsImportModalOpen(true)} className="btn-secondary flex items-center gap-2 text-sm bg-green-50 text-green-700 border-green-300 hover:bg-green-100">
            <FiUpload /> استيراد
          </button>
          <button onClick={handleExportExcel} className="btn-secondary flex items-center gap-2 text-sm bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100">
            <FiDownload /> Excel
          </button>
          <button onClick={handleExportCSV} className="btn-secondary flex items-center gap-2 text-sm">
            <FiDownload /> CSV
          </button>
          <button onClick={handleExportJSON} className="btn-secondary flex items-center gap-2 text-sm">
            <FiDownload /> JSON
          </button>
          <button onClick={handlePrint} className="btn-secondary flex items-center gap-2 text-sm">
            <FiPrinter />
          </button>
          <button onClick={handleAddDriver} className="btn-primary flex items-center gap-2">
            <FiPlus /> إضافة سائق
          </button>
        </div>
      </div>

      {/* شريط الفلاتر */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4 mb-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute right-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="البحث بالاسم، الهاتف، أو الهوية الوطنية..."
              value={searchQuery}
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              className="input-field pr-10"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => dispatch(setFilterStatus(e.target.value))}
            className="input-field lg:w-36"
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">غير نشط</option>
            <option value="suspended">موقوف</option>
          </select>

          <select
            value={licenseFilter}
            onChange={(e) => setLicenseFilter(e.target.value)}
            className="input-field lg:w-44"
          >
            <option value="all">جميع الرخص</option>
            <option value="valid">رخص سارية</option>
            <option value="expiring">قريبة الانتهاء (30 يوم)</option>
            <option value="expired">رخص منتهية</option>
          </select>

          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="input-field lg:w-44"
          >
            <option value="all">جميع المركبات</option>
            <option value="with_vehicle">لديه مركبة</option>
            <option value="without_vehicle">بدون مركبة</option>
            {vehicles.filter(v => v.status === 'active').map(v => (
              <option key={v.id} value={v.id}>{v.plate_number} - {v.make}</option>
            ))}
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="input-field lg:w-36"
          >
            <option value="all">جميع التقييمات</option>
            <option value="5">⭐⭐⭐⭐⭐ (5)</option>
            <option value="4">⭐⭐⭐⭐ (4)</option>
            <option value="3">⭐⭐⭐ (3)</option>
            <option value="2">⭐⭐ (2)</option>
            <option value="1">⭐ (1)</option>
            <option value="0">بدون تقييم</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field lg:w-36"
          >
            <option value="name">الاسم</option>
            <option value="rating">التقييم</option>
            <option value="license_expiry">انتهاء الرخصة</option>
            <option value="join_date">تاريخ الانضمام</option>
            <option value="city">المدينة</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="input-field lg:w-28"
          >
            <option value="asc">تصاعدي</option>
            <option value="desc">تنازلي</option>
          </select>

          <select
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="input-field lg:w-24"
          >
            <option value="12">12</option>
            <option value="24">24</option>
            <option value="48">48</option>
            <option value="100">100</option>
          </select>

          {/* أزرار تبديل العرض */}
          <div className="flex rounded-lg overflow-hidden" style={{ borderColor: colors.borderMedium || 'var(--border-medium)', borderWidth: '1px' }}>
            <button
              onClick={() => setViewMode('grid')}
              className="p-2.5 transition-colors"
              style={{
                backgroundColor: viewMode === 'grid' ? (colors.primary || 'var(--color-primary)') : (colors.cardBg || 'var(--card-bg)'),
                color: viewMode === 'grid' ? 'white' : (colors.textSecondary || 'var(--text-secondary)')
              }}
            >
              <FiGrid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className="p-2.5 transition-colors"
              style={{
                backgroundColor: viewMode === 'table' ? (colors.primary || 'var(--color-primary)') : (colors.cardBg || 'var(--card-bg)'),
                color: viewMode === 'table' ? 'white' : (colors.textSecondary || 'var(--text-secondary)')
              }}
            >
              <FiList className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* شريط الفلاتر النشطة */}
        {(vehicleFilter !== 'all' || ratingFilter !== 'all' || licenseFilter !== 'all' || filterStatus !== 'all') && (
          <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b" style={{ borderColor: colors.borderLight || 'var(--border-light)' }}>
            <span className="text-sm text-gray-500">الفلاتر النشطة:</span>
            {filterStatus !== 'all' && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs flex items-center gap-1">
                الحالة: {filterStatus === 'active' ? 'نشط' : filterStatus === 'inactive' ? 'غير نشط' : 'موقوف'}
                <button onClick={() => dispatch(setFilterStatus('all'))} className="hover:text-blue-900">×</button>
              </span>
            )}
            {licenseFilter !== 'all' && (
              <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs flex items-center gap-1">
                الرخصة: {licenseFilter === 'valid' ? 'سارية' : licenseFilter === 'expiring' ? 'قريبة الانتهاء' : 'منتهية'}
                <button onClick={() => setLicenseFilter('all')} className="hover:text-orange-900">×</button>
              </span>
            )}
            {vehicleFilter !== 'all' && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs flex items-center gap-1">
                المركبة: {vehicleFilter === 'with_vehicle' ? 'لديه مركبة' : vehicleFilter === 'without_vehicle' ? 'بدون مركبة' : vehicles.find(v => String(v.id) === String(vehicleFilter))?.plate_number}
                <button onClick={() => setVehicleFilter('all')} className="hover:text-purple-900">×</button>
              </span>
            )}
            {ratingFilter !== 'all' && (
              <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs flex items-center gap-1">
                التقييم: {ratingFilter} ⭐
                <button onClick={() => setRatingFilter('all')} className="hover:text-yellow-900">×</button>
              </span>
            )}
            <button 
              onClick={() => {
                dispatch(setFilterStatus('all'));
                setLicenseFilter('all');
                setVehicleFilter('all');
                setRatingFilter('all');
              }}
              className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs hover:bg-gray-200"
            >
              مسح الكل
            </button>
          </div>
        )}

        {/* عرض Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <FiLoader className="w-12 h-12 text-blue-500 animate-spin mb-4" />
            <p className="text-gray-500">جاري تحميل البيانات...</p>
          </div>
        ) : viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {paginatedDrivers.map((driver) => {
                const licenseStatus = getLicenseStatus(driver);
                return (
                  <motion.div
                    key={driver.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-300"
                    style={{
                      backgroundColor: colors.cardBg || 'var(--card-bg)',
                      borderColor: colors.cardBorder || 'var(--card-border)',
                      borderWidth: '1px',
                      borderStyle: 'solid'
                    }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={driver.avatar?.startsWith('data:') ? driver.avatar : driver.avatar?.startsWith('image/') ? `data:${driver.avatar}` : driver.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(driver.name)}&background=random`}
                          alt={driver.name}
                          className="w-14 h-14 rounded-full shadow-md object-cover"
                        />
                        <div>
                          <h3 className="font-bold" style={{ color: colors.textPrimary || 'var(--text-primary)' }}>{driver.name}</h3>
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${driver.status === 'active' ? 'bg-green-100 text-green-700' :
                            driver.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                            }`}>
                            {driver.status === 'active' ? 'نشط' : driver.status === 'suspended' ? 'موقوف' : 'غير نشط'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => navigate(`/drivers/${driver.id}`)}
                          className="p-2 hover:bg-green-50 rounded-lg transition-colors text-green-600"
                          title="عرض"
                        >
                          <FiEye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEditDriver(driver)}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600"
                          title="تعديل"
                        >
                          <FiEdit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(driver)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600"
                          title="حذف"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2" style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>
                        <FiPhone style={{ color: colors.primary || 'var(--color-primary)' }} className="w-4 h-4" />
                        <span>{driver.phone}</span>
                      </div>
                      {driver.city && (
                        <div className="flex items-center gap-2" style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>
                          <FiMapPin style={{ color: colors.primary || 'var(--color-primary)' }} className="w-4 h-4" />
                          <span>{driver.city}</span>
                        </div>
                      )}
                      {driver.join_date && (
                        <div className="flex items-center gap-2" style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>
                          <FiCalendar style={{ color: colors.primary || 'var(--color-primary)' }} className="w-4 h-4" />
                          <span>{driver.join_date}</span>
                        </div>
                      )}
                      <div className="pt-2 border-t" style={{ borderColor: colors.borderLight || 'var(--border-light)' }}>
                        <div className="flex items-center justify-between mb-1">
                          <span style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>الرخصة:</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${licenseStatus.color}`}>
                            {licenseStatus.text}
                          </span>
                        </div>
                        <p style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>المركبة: <span className="font-medium" style={{ color: colors.textPrimary || 'var(--text-primary)' }}>{driver.vehicle || getDriverVehicle(driver.id)?.plate_number || '-'}</span></p>
                        <div className="flex items-center gap-1 mt-1">
                          <span className="text-yellow-500">⭐</span>
                          <span className="font-bold" style={{ color: colors.textPrimary || 'var(--text-primary)' }}>{driver.rating || 0}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate(`/drivers/${driver.id}`)}
                        className="w-full mt-3 btn-primary py-2 text-sm flex items-center justify-center gap-2"
                      >
                        <FiEye /> عرض الملف الكامل
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* عرض الجدول */}
        {!loading && viewMode === 'table' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">السائق</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الهاتف</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المدينة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">المركبة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الرخصة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">الحالة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">التقييم</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">تاريخ الانضمام</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedDrivers.map((driver) => {
                  const licenseStatus = getLicenseStatus(driver);
                  const driverVehicle = getDriverVehicle(driver.id);
                  return (
                    <tr key={driver.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={driver.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(driver.name)}&background=random`}
                            alt={driver.name}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <p className="font-semibold text-gray-800">{driver.name}</p>
                            <p className="text-xs text-gray-500">{driver.national_id || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{driver.phone}</td>
                      <td className="px-4 py-3 text-gray-700">
                        {driver.city ? (
                          <span className="flex items-center gap-1">
                            <FiMapPin className="w-3 h-3 text-gray-400" />
                            {driver.city}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {driverVehicle ? (
                          <span className="flex items-center gap-1">
                            <FiTruck className="w-3 h-3 text-blue-500" />
                            {driverVehicle.plate_number}
                          </span>
                        ) : driver.vehicle || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${licenseStatus.color}`}>
                            {licenseStatus.text}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">
                            {driver.license_expiry || driver.licenseExpiry || '-'}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${driver.status === 'active' ? 'bg-green-100 text-green-700' :
                          driver.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                          }`}>
                          {driver.status === 'active' ? 'نشط' : driver.status === 'suspended' ? 'موقوف' : 'غير نشط'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <span className="text-yellow-500">⭐</span>
                          <span className="font-bold">{driver.rating || 0}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {driver.join_date ? (
                          <span className="flex items-center gap-1">
                            <FiCalendar className="w-3 h-3 text-gray-400" />
                            {driver.join_date}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => navigate(`/drivers/${driver.id}`)}
                            className="p-2 hover:bg-green-50 rounded-lg transition-colors text-green-600"
                            title="عرض"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditDriver(driver)}
                            className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600"
                            title="تعديل"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(driver)}
                            className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600"
                            title="حذف"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredAndSortedDrivers.length}
          />
        )}
      </div>

      <DriverModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDriver}
        driver={selectedDriver}
      />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDriverToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="حذف السائق"
        message={`هل أنت متأكد من حذف السائق "${driverToDelete?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        type="danger"
        loading={deleteLoading}
      />

      <ImportDriversModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportDrivers}
      />
    </div>
  );
};

export default Drivers;
