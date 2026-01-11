import { useEffect, useState, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUsers, FiTruck, FiAlertCircle, FiDollarSign, FiTrendingDown, FiTool, FiTrendingUp, FiShield, FiFileText, FiRefreshCw } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import StatsCard from '../components/common/StatsCard';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import { fetchDrivers } from '../store/slices/driversSlice';
import { fetchVehicles } from '../store/slices/vehiclesSlice';
import { fetchPayments } from '../store/slices/paymentsSlice';
import { fetchDebts } from '../store/slices/debtsSlice';
import { fetchOwnershipVehicles } from '../store/slices/ownershipVehiclesSlice';
import { fetchExpenses } from '../store/slices/expensesSlice';
import { fetchMaintenance, fetchUpcomingMaintenance, fetchOverdueMaintenance } from '../store/slices/maintenanceSlice';
import { fetchInsurances, fetchInsuranceStats } from '../store/slices/insuranceSlice';
import { fetchLicenses, fetchLicenseStats } from '../store/slices/licensesSlice';
import { useTheme } from '../contexts/ThemeContext';
import { formatNumber, formatCurrency } from '../utils/formatters';

const Dashboard = () => {
  const [error, setError] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};

  const { drivers } = useSelector((state) => state.drivers);
  const { vehicles } = useSelector((state) => state.vehicles);
  const { payments } = useSelector((state) => state.payments);
  const { debts } = useSelector((state) => state.debts);
  const { ownershipVehicles } = useSelector((state) => state.ownershipVehicles);
  const { expenses } = useSelector((state) => state.expenses);
  const { maintenance, upcoming = [], overdue = [] } = useSelector((state) => state.maintenance);
  const { insurances = [], stats: insuranceStats } = useSelector((state) => state.insurance);
  const { driverLicenses = [], vehicleLicenses = [], stats: licenseStats } = useSelector((state) => state.licenses);

  // تحميل البيانات الأساسية
  const loadPrimaryData = useCallback(async () => {
    try {
      await Promise.all([
        dispatch(fetchDrivers()).unwrap(),
        dispatch(fetchVehicles()).unwrap(),
        dispatch(fetchPayments()).unwrap(),
      ]);
    } catch (e) {
      console.error('خطأ في تحميل البيانات الأساسية:', e);
    }
  }, [dispatch]);

  // تحميل البيانات الثانوية
  const loadSecondaryData = useCallback(async () => {
    try {
      await Promise.all([
        dispatch(fetchDebts()),
        dispatch(fetchOwnershipVehicles()),
        dispatch(fetchExpenses()),
        dispatch(fetchMaintenance()),
      ]);
    } catch (e) {
      console.error('خطأ في تحميل البيانات الثانوية:', e);
    }
  }, [dispatch]);

  // تحميل البيانات الإضافية
  const loadTertiaryData = useCallback(async () => {
    try {
      await Promise.all([
        dispatch(fetchUpcomingMaintenance(30)),
        dispatch(fetchOverdueMaintenance()),
        dispatch(fetchInsurances()),
        dispatch(fetchInsuranceStats()),
        dispatch(fetchLicenses('driver')),
        dispatch(fetchLicenses('vehicle')),
        dispatch(fetchLicenseStats()),
      ]);
    } catch (e) {
      console.error('خطأ في تحميل البيانات الإضافية:', e);
    }
  }, [dispatch]);

  // تحميل كل البيانات
  const loadAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      await loadPrimaryData();
      await loadSecondaryData();
      await loadTertiaryData();
    } catch (e) {
      setError(e.message);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [loadPrimaryData, loadSecondaryData, loadTertiaryData]);

  // تحميل البيانات عند فتح الصفحة
  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // حساب الإحصائيات باستخدام useMemo للأداء
  const stats = useMemo(() => {
    const activeDrivers = drivers.filter(d => d.status === 'active').length;
    const availableVehicles = vehicles.filter(v => v.status === 'active').length;
    const assignedVehicles = vehicles.filter(v => v.assigned_driver).length;

    const totalRevenue = payments.filter(p => ['paid', 'completed'].includes(p.status))
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const pendingPayments = payments.filter(p => p.status === 'pending').length;

    const totalDebts = debts.reduce((sum, d) => sum + parseFloat(d.total_debt || d.total_amount || 0), 0);
    const paidDebts = debts.reduce((sum, d) => sum + parseFloat(d.paid_amount || 0), 0);
    const remainingDebts = debts.reduce((sum, d) => sum + parseFloat(d.remaining_amount || 0), 0);

    const totalOwnership = ownershipVehicles.reduce((sum, v) => sum + parseFloat(v.total_price || 0), 0);
    const paidOwnership = ownershipVehicles.reduce((sum, v) => sum + parseFloat(v.paid_amount || 0) + parseFloat(v.down_payment || 0), 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const totalMaintenanceCost = maintenance.reduce((sum, m) => sum + parseFloat(m.cost || 0), 0);
    const netProfit = totalRevenue - totalExpenses - totalMaintenanceCost;

    return {
      activeDrivers, availableVehicles, assignedVehicles,
      totalRevenue, pendingPayments,
      totalDebts, paidDebts, remainingDebts,
      totalOwnership, paidOwnership,
      totalExpenses, totalMaintenanceCost, netProfit
    };
  }, [drivers, vehicles, payments, debts, ownershipVehicles, expenses, maintenance]);

  // إحصائيات التأمين والرخص
  const alertStats = useMemo(() => ({
    activeInsurances: insuranceStats?.active || 0,
    warningInsurances: insuranceStats?.warning || 0,
    expiredInsurances: insuranceStats?.expired || 0,
    activeDriverLicenses: licenseStats?.driver?.active || 0,
    warningDriverLicenses: licenseStats?.driver?.warning || 0,
    expiredDriverLicenses: licenseStats?.driver?.expired || 0,
    activeVehicleLicenses: licenseStats?.vehicle?.active || 0,
    warningVehicleLicenses: licenseStats?.vehicle?.warning || 0,
    expiredVehicleLicenses: licenseStats?.vehicle?.expired || 0,
  }), [insuranceStats, licenseStats]);

  // بطاقات الإحصائيات
  const statsCards = useMemo(() => [
    { icon: FiUsers, label: 'إجمالي السائقين', value: formatNumber(drivers.length), color: 'bg-blue-500', subtitle: `نشط: ${formatNumber(stats.activeDrivers)}` },
    { icon: FiTruck, label: 'إجمالي المركبات', value: formatNumber(vehicles.length), color: 'bg-purple-500', subtitle: `متاح: ${formatNumber(stats.availableVehicles)}` },
    { icon: FiTrendingUp, label: 'الإيرادات المحصلة', value: formatCurrency(stats.totalRevenue), color: 'bg-green-500', subtitle: `معلق: ${formatNumber(stats.pendingPayments)}` },
    { icon: FiTrendingDown, label: 'إجمالي المصروفات', value: formatCurrency(stats.totalExpenses), color: 'bg-red-500', subtitle: `${formatNumber(expenses.length)} مصروف` },
    { icon: FiTool, label: 'تكاليف الصيانة', value: formatCurrency(stats.totalMaintenanceCost), color: 'bg-blue-600', subtitle: `${formatNumber(maintenance.length)} سجل` },
    { icon: FiDollarSign, label: 'صافي الربح', value: formatCurrency(stats.netProfit), color: stats.netProfit >= 0 ? 'bg-emerald-500' : 'bg-red-600', subtitle: stats.netProfit >= 0 ? 'ربح' : 'خسارة' },
    { icon: FiAlertCircle, label: 'الديون المتبقية', value: formatCurrency(stats.remainingDebts), color: 'bg-orange-500', subtitle: `من ${formatCurrency(stats.totalDebts)}` },
    { icon: FiTool, label: 'تنبيهات الصيانة', value: formatNumber(upcoming.length + overdue.length), color: overdue.length > 0 ? 'bg-red-500' : 'bg-orange-500', subtitle: `متأخرة: ${formatNumber(overdue.length)} | قادمة: ${formatNumber(upcoming.length)}` },
    { icon: FiShield, label: 'التأمينات', value: formatNumber(insurances.length), color: alertStats.expiredInsurances > 0 ? 'bg-red-500' : alertStats.warningInsurances > 0 ? 'bg-orange-500' : 'bg-green-500', subtitle: `سارية: ${alertStats.activeInsurances} | تحذير: ${alertStats.warningInsurances}` },
    { icon: FiFileText, label: 'رخص القيادة', value: formatNumber(driverLicenses.length), color: alertStats.expiredDriverLicenses > 0 ? 'bg-red-500' : alertStats.warningDriverLicenses > 0 ? 'bg-orange-500' : 'bg-green-500', subtitle: `سارية: ${alertStats.activeDriverLicenses} | تحذير: ${alertStats.warningDriverLicenses}` },
    { icon: FiFileText, label: 'رخص المركبات', value: formatNumber(vehicleLicenses.length), color: alertStats.expiredVehicleLicenses > 0 ? 'bg-red-500' : alertStats.warningVehicleLicenses > 0 ? 'bg-orange-500' : 'bg-green-500', subtitle: `سارية: ${alertStats.activeVehicleLicenses} | تحذير: ${alertStats.warningVehicleLicenses}` },
  ], [drivers, vehicles, stats, expenses, maintenance, upcoming, overdue, insurances, driverLicenses, vehicleLicenses, alertStats]);

  // بيانات الرسوم البيانية
  const chartData = useMemo(() => ({
    statusData: [
      { name: 'نشط', value: stats.availableVehicles, color: '#10b981' },
      { name: 'مخصص', value: stats.assignedVehicles, color: '#0ea5e9' },
      { name: 'صيانة', value: vehicles.filter(v => v.status === 'maintenance').length, color: '#f59e0b' },
    ],
    financialData: [
      { name: 'الإيرادات', value: stats.totalRevenue, fill: '#10b981' },
      { name: 'المصروفات', value: stats.totalExpenses, fill: '#ef4444' },
      { name: 'الصيانة', value: stats.totalMaintenanceCost, fill: '#3b82f6' },
      { name: 'صافي الربح', value: stats.netProfit, fill: stats.netProfit >= 0 ? '#059669' : '#dc2626' },
    ],
    paymentsByPlan: [
      { plan: 'يومي', amount: payments.filter(p => p.plan === 'daily').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) },
      { plan: 'أسبوعي', amount: payments.filter(p => p.plan === 'weekly').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) },
      { plan: 'شهري', amount: payments.filter(p => p.plan === 'monthly').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) },
    ],
  }), [stats, vehicles, payments]);

  // عرض Skeleton أثناء التحميل الأولي
  if (initialLoading) {
    return <DashboardSkeleton />;
  }

  // عرض رسالة الخطأ
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="text-red-500 text-xl mb-4">حدث خطأ: {error}</div>
        <button onClick={() => loadAllData(true)} className="btn-primary flex items-center gap-2">
          <FiRefreshCw /> إعادة تحميل
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: colors.textPrimary || 'var(--text-primary)' }}>لوحة التحكم</h1>
            <p className="mt-1" style={{ color: colors.textSecondary || 'var(--text-secondary)' }}>نظرة عامة على النظام</p>
          </div>
          <button
            onClick={() => loadAllData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all"
          >
            <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'جاري التحديث...' : 'تحديث'}
          </button>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat, index) => (
          <StatsCard key={index} {...stat} />
        ))}
      </div>

      {/* تنبيهات الصيانة */}
      {(upcoming.length > 0 || overdue.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overdue.length > 0 && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
              className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg cursor-pointer hover:bg-red-100 transition-colors"
              onClick={() => navigate('/maintenance')}>
              <div className="flex items-center gap-3">
                <FiAlertCircle className="text-red-600 text-2xl" />
                <div>
                  <p className="font-bold text-red-800">صيانات متأخرة</p>
                  <p className="text-sm text-red-600">{overdue.length} مركبة تحتاج صيانة فورية</p>
                </div>
              </div>
            </motion.div>
          )}
          {upcoming.length > 0 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-lg cursor-pointer hover:bg-orange-100 transition-colors"
              onClick={() => navigate('/maintenance')}>
              <div className="flex items-center gap-3">
                <FiTool className="text-orange-600 text-2xl" />
                <div>
                  <p className="font-bold text-orange-800">صيانات قادمة</p>
                  <p className="text-sm text-orange-600">{upcoming.length} مركبة تحتاج صيانة خلال 30 يوم</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* تنبيهات التأمين والرخص */}
      {(alertStats.expiredInsurances > 0 || alertStats.warningInsurances > 0 || alertStats.expiredDriverLicenses > 0 || alertStats.warningDriverLicenses > 0) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
          <h3 className="text-xl font-bold text-gray-800 mb-4">تنبيهات التأمين والرخص</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(alertStats.expiredInsurances > 0 || alertStats.warningInsurances > 0) && (
              <div className={`p-4 rounded-lg border-l-4 cursor-pointer hover:shadow-md transition-all ${alertStats.expiredInsurances > 0 ? 'bg-red-50 border-red-500' : 'bg-orange-50 border-orange-500'}`}
                onClick={() => navigate('/insurance')}>
                <div className="flex items-center gap-3 mb-2">
                  <FiShield className={`text-2xl ${alertStats.expiredInsurances > 0 ? 'text-red-600' : 'text-orange-600'}`} />
                  <h4 className={`font-bold ${alertStats.expiredInsurances > 0 ? 'text-red-800' : 'text-orange-800'}`}>التأمينات</h4>
                </div>
                <div className="space-y-1 text-sm">
                  {alertStats.expiredInsurances > 0 && <p className="text-red-600">منتهية: {alertStats.expiredInsurances}</p>}
                  {alertStats.warningInsurances > 0 && <p className="text-orange-600">قريبة من الانتهاء: {alertStats.warningInsurances}</p>}
                </div>
              </div>
            )}
            {(alertStats.expiredDriverLicenses > 0 || alertStats.warningDriverLicenses > 0) && (
              <div className={`p-4 rounded-lg border-l-4 cursor-pointer hover:shadow-md transition-all ${alertStats.expiredDriverLicenses > 0 ? 'bg-red-50 border-red-500' : 'bg-orange-50 border-orange-500'}`}
                onClick={() => navigate('/licenses')}>
                <div className="flex items-center gap-3 mb-2">
                  <FiFileText className={`text-2xl ${alertStats.expiredDriverLicenses > 0 ? 'text-red-600' : 'text-orange-600'}`} />
                  <h4 className={`font-bold ${alertStats.expiredDriverLicenses > 0 ? 'text-red-800' : 'text-orange-800'}`}>رخص القيادة</h4>
                </div>
                <div className="space-y-1 text-sm">
                  {alertStats.expiredDriverLicenses > 0 && <p className="text-red-600">منتهية: {alertStats.expiredDriverLicenses}</p>}
                  {alertStats.warningDriverLicenses > 0 && <p className="text-orange-600">قريبة من الانتهاء: {alertStats.warningDriverLicenses}</p>}
                </div>
              </div>
            )}
            {(alertStats.expiredVehicleLicenses > 0 || alertStats.warningVehicleLicenses > 0) && (
              <div className={`p-4 rounded-lg border-l-4 cursor-pointer hover:shadow-md transition-all ${alertStats.expiredVehicleLicenses > 0 ? 'bg-red-50 border-red-500' : 'bg-orange-50 border-orange-500'}`}
                onClick={() => navigate('/licenses')}>
                <div className="flex items-center gap-3 mb-2">
                  <FiFileText className={`text-2xl ${alertStats.expiredVehicleLicenses > 0 ? 'text-red-600' : 'text-orange-600'}`} />
                  <h4 className={`font-bold ${alertStats.expiredVehicleLicenses > 0 ? 'text-red-800' : 'text-orange-800'}`}>رخص المركبات</h4>
                </div>
                <div className="space-y-1 text-sm">
                  {alertStats.expiredVehicleLicenses > 0 && <p className="text-red-600">منتهية: {alertStats.expiredVehicleLicenses}</p>}
                  {alertStats.warningVehicleLicenses > 0 && <p className="text-orange-600">قريبة من الانتهاء: {alertStats.warningVehicleLicenses}</p>}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
      {/*
 رسم بياني: الإيرادات vs المصروفات */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
        <h3 className="text-xl font-bold text-gray-800 mb-4">الإيرادات والمصروفات</h3>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData.financialData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis tickFormatter={(value) => formatNumber(value)} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            <Legend />
            <Bar dataKey="value" radius={[8, 8, 0, 0]}>
              {chartData.financialData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* رسوم بيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="card">
          <h3 className="text-xl font-bold text-gray-800 mb-4">المدفوعات حسب الخطة</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.paymentsByPlan}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="plan" />
              <YAxis tickFormatter={(value) => formatNumber(value)} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="amount" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card">
          <h3 className="text-xl font-bold text-gray-800 mb-4">حالة المركبات</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={chartData.statusData} cx="50%" cy="50%" labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100} dataKey="value">
                {chartData.statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* إحصائيات مالية إضافية */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <h4 className="text-lg font-semibold mb-3 opacity-90">إجمالي الديون</h4>
          <p className="text-3xl font-bold mb-2">{formatCurrency(stats.totalDebts)}</p>
          <div className="flex justify-between text-sm opacity-90">
            <span>مسدد: {formatNumber(stats.paidDebts)}</span>
            <span>متبقي: {formatNumber(stats.remainingDebts)}</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <h4 className="text-lg font-semibold mb-3 opacity-90">عقود التمليك</h4>
          <p className="text-3xl font-bold mb-2">{formatNumber(ownershipVehicles.length)}</p>
          <div className="flex justify-between text-sm opacity-90">
            <span>نشط: {formatNumber(ownershipVehicles.filter(v => v.status === 'active').length)}</span>
            <span>مكتمل: {formatNumber(ownershipVehicles.filter(v => v.status === 'completed').length)}</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
          <h4 className="text-lg font-semibold mb-3 opacity-90">إجمالي التمليك</h4>
          <p className="text-3xl font-bold mb-2">{formatCurrency(stats.totalOwnership)}</p>
          <div className="flex justify-between text-sm opacity-90">
            <span>مسدد: {formatNumber(stats.paidOwnership)}</span>
            <span>متبقي: {formatNumber(stats.totalOwnership - stats.paidOwnership)}</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="card bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <h4 className="text-lg font-semibold mb-3 opacity-90">صافي الربح</h4>
          <p className="text-3xl font-bold mb-2">{formatCurrency(stats.netProfit)}</p>
          <div className="flex justify-between text-sm opacity-90">
            <span>إيرادات: {formatNumber(stats.totalRevenue)}</span>
            <span>مصروفات: {formatNumber(stats.totalExpenses + stats.totalMaintenanceCost)}</span>
          </div>
        </motion.div>
      </div>
      {/* 
قوائم السائقين والمدفوعات */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">أفضل السائقين</h3>
            <button onClick={() => navigate('/drivers')} className="text-primary-600 text-sm hover:underline">عرض الكل</button>
          </div>
          <div className="space-y-3">
            {[...drivers].filter(d => d.status === 'active').sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 5).map((driver) => (
              <div key={driver.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => navigate(`/drivers/${driver.id}`)}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <FiUsers className="text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{driver.name}</p>
                    <p className="text-sm text-gray-600">{driver.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-yellow-500 text-sm">⭐ {driver.rating || 'N/A'}</span>
                  <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">نشط</span>
                </div>
              </div>
            ))}
            {drivers.filter(d => d.status === 'active').length === 0 && (
              <p className="text-center text-gray-500 py-4">لا يوجد سائقين نشطين</p>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">المدفوعات المعلقة</h3>
            <button onClick={() => navigate('/payments')} className="text-primary-600 text-sm hover:underline">عرض الكل</button>
          </div>
          <div className="space-y-3">
            {payments.filter(p => p.status === 'pending' || p.status === 'overdue').slice(0, 5).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div>
                  <p className="font-semibold text-gray-800">{payment.driver_name || 'غير محدد'}</p>
                  <p className="text-sm text-gray-600">استحقاق: {payment.due_date || 'غير محدد'}</p>
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-800">{formatCurrency(payment.amount)}</p>
                  <span className={`text-xs px-2 py-1 rounded-full ${payment.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {payment.status === 'overdue' ? 'متأخر' : 'معلق'}
                  </span>
                </div>
              </div>
            ))}
            {payments.filter(p => p.status === 'pending' || p.status === 'overdue').length === 0 && (
              <p className="text-center text-gray-500 py-4">لا توجد مدفوعات معلقة</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;