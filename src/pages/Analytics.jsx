import { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import {
  FiTrendingUp, FiTrendingDown, FiUsers, FiTruck, FiDollarSign,
  FiBarChart2, FiPieChart, FiActivity, FiRefreshCw, FiCalendar,
  FiPercent, FiTarget, FiAward, FiAlertCircle
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { formatCurrency, formatNumber } from '../utils/formatters';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

const Analytics = () => {
  const [period, setPeriod] = useState('month');
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [expensesData, setExpensesData] = useState(null);
  const [driversData, setDriversData] = useState(null);
  const [vehiclesData, setVehiclesData] = useState(null);

  // Fetch all data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [dashRes, trendsRes, kpisRes, compRes] = await Promise.all([
        analyticsAPI.getDashboard(period),
        analyticsAPI.getTrends(12),
        analyticsAPI.getKPIs(period),
        analyticsAPI.getComparison(period)
      ]);
      
      setDashboard(dashRes.data.summary);
      setTrends(trendsRes.data.trends || []);
      setKpis(kpisRes.data.kpis);
      setComparison(compRes.data.comparison);
    } catch (error) {
      console.error('خطأ:', error);
      toast.error('خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (tab) => {
    try {
      if (tab === 'revenue' && !revenueData) {
        const res = await analyticsAPI.getRevenue({ period, groupBy: 'day' });
        setRevenueData(res.data);
      }
      if (tab === 'expenses' && !expensesData) {
        const res = await analyticsAPI.getExpenses({ period, groupBy: 'day' });
        setExpensesData(res.data);
      }
      if (tab === 'drivers' && !driversData) {
        const res = await analyticsAPI.getDrivers(period);
        setDriversData(res.data);
      }
      if (tab === 'vehicles' && !vehiclesData) {
        const res = await analyticsAPI.getVehicles(period);
        setVehiclesData(res.data);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchData(); }, [period]);
  useEffect(() => { fetchTabData(activeTab); }, [activeTab]);

  const tabs = [
    { id: 'overview', label: 'نظرة عامة', icon: FiActivity },
    { id: 'revenue', label: 'الإيرادات', icon: FiTrendingUp },
    { id: 'expenses', label: 'المصروفات', icon: FiTrendingDown },
    { id: 'drivers', label: 'السائقين', icon: FiUsers },
    { id: 'vehicles', label: 'المركبات', icon: FiTruck },
    { id: 'kpis', label: 'مؤشرات الأداء', icon: FiTarget }
  ];

  const GrowthBadge = ({ value }) => {
    const isPositive = value >= 0;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
        {isPositive ? <FiTrendingUp className="w-3 h-3" /> : <FiTrendingDown className="w-3 h-3" />}
        {Math.abs(value)}%
      </span>
    );
  };

  if (loading && !dashboard) {
    return (
      <div className="flex items-center justify-center h-96">
        <FiRefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg">
            <FiBarChart2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">التحليلات</h1>
            <p className="text-sm text-gray-500">تحليل شامل للأداء والإحصائيات</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select value={period} onChange={e => setPeriod(e.target.value)}
            className="px-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
            <option value="week">آخر أسبوع</option>
            <option value="month">آخر شهر</option>
            <option value="quarter">آخر 3 أشهر</option>
            <option value="year">آخر سنة</option>
          </select>
          <button onClick={fetchData} disabled={loading}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard title="الإيرادات" value={formatCurrency(dashboard.revenue?.total || 0)} 
            growth={dashboard.revenue?.growth} icon={FiTrendingUp} color="green" />
          <SummaryCard title="المصروفات" value={formatCurrency(dashboard.expenses?.total || 0)} 
            growth={dashboard.expenses?.growth} icon={FiTrendingDown} color="red" />
          <SummaryCard title="صافي الربح" value={formatCurrency(dashboard.profit?.net || 0)} 
            subtitle={`هامش: ${dashboard.profit?.margin}%`} icon={FiDollarSign} color="blue" />
          <SummaryCard title="السائقين" value={dashboard.drivers?.total || 0} 
            subtitle={`نشط: ${dashboard.drivers?.active}`} icon={FiUsers} color="purple" />
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="flex border-b overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700'
              }`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Trends Chart */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4">الاتجاهات المالية (آخر 12 شهر)</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={l => `الشهر: ${l}`} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" name="الإيرادات" stroke="#10B981" fill="#10B98133" />
                    <Area type="monotone" dataKey="expenses" name="المصروفات" stroke="#EF4444" fill="#EF444433" />
                    <Area type="monotone" dataKey="profit" name="الربح" stroke="#3B82F6" fill="#3B82F633" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Comparison Cards */}
              {comparison && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <ComparisonCard title="الإيرادات" data={comparison.revenue} />
                  <ComparisonCard title="المصروفات" data={comparison.expenses} />
                  <ComparisonCard title="صافي الربح" data={comparison.profit} />
                </div>
              )}
            </div>
          )}

          {/* Revenue Tab */}
          {activeTab === 'revenue' && revenueData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Revenue by Period */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">الإيرادات حسب الفترة</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={revenueData.byPeriod?.slice(-14) || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="revenue" name="الإيرادات" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="pending" name="معلق" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Revenue by Type */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">الإيرادات حسب النوع</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={revenueData.byType || []} dataKey="total" nameKey="type" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {(revenueData.byType || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Top Drivers */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><FiAward className="text-yellow-500" /> أعلى السائقين إيراداً</h3>
                <div className="space-y-2">
                  {(revenueData.topDrivers || []).slice(0, 5).map((d, i) => (
                    <div key={d.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-orange-500' : 'bg-blue-500'}`}>{i + 1}</span>
                        <span className="font-medium">{d.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">{formatCurrency(d.total)}</p>
                        <p className="text-xs text-gray-500">{d.payments} دفعة</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Expenses Tab */}
          {activeTab === 'expenses' && expensesData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Expenses by Period */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">المصروفات حسب الفترة</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={expensesData.expensesByPeriod?.slice(-14) || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Line type="monotone" dataKey="total" name="المصروفات" stroke="#EF4444" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Expenses by Category */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">المصروفات حسب الفئة</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={expensesData.expensesByCategory || []} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name || 'أخرى'} ${(percent * 100).toFixed(0)}%`}>
                        {(expensesData.expensesByCategory || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Maintenance */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">تكاليف الصيانة</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={expensesData.maintenanceByPeriod?.slice(-10) || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => formatCurrency(v)} />
                      <Bar dataKey="total" name="الصيانة" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">الصيانة حسب النوع</h3>
                  <div className="space-y-2">
                    {(expensesData.maintenanceByType || []).slice(0, 5).map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm">{m.type || 'أخرى'}</span>
                        <div className="text-right">
                          <span className="font-medium text-orange-600">{formatCurrency(m.total)}</span>
                          <span className="text-xs text-gray-500 mr-2">({m.count})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Drivers Tab */}
          {activeTab === 'drivers' && driversData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Status Distribution */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">توزيع الحالات</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={driversData.statusDistribution || []} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name === 'active' ? 'نشط' : name === 'inactive' ? 'غير نشط' : 'موقوف'} ${(percent * 100).toFixed(0)}%`}>
                        {(driversData.statusDistribution || []).map((entry, i) => (
                          <Cell key={i} fill={entry.status === 'active' ? '#10B981' : entry.status === 'inactive' ? '#F59E0B' : '#EF4444'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* New Drivers by Month */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">السائقين الجدد شهرياً</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={driversData.newDriversByMonth?.slice(-6).reverse() || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="سائقين جدد" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Driver Performance */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4">أداء السائقين</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-right">السائق</th>
                        <th className="px-3 py-2 text-right">الحالة</th>
                        <th className="px-3 py-2 text-right">المدفوعات</th>
                        <th className="px-3 py-2 text-right">الإجمالي</th>
                        <th className="px-3 py-2 text-right">المتأخرة</th>
                        <th className="px-3 py-2 text-right">الديون</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {(driversData.driverPerformance || []).slice(0, 10).map(d => (
                        <tr key={d.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium">{d.name}</td>
                          <td className="px-3 py-2"><span className={`px-2 py-1 rounded-full text-xs ${d.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{d.status === 'active' ? 'نشط' : 'غير نشط'}</span></td>
                          <td className="px-3 py-2">{d.paid_count}</td>
                          <td className="px-3 py-2 text-green-600 font-medium">{formatCurrency(d.total_paid)}</td>
                          <td className="px-3 py-2 text-red-600">{d.overdue_count}</td>
                          <td className="px-3 py-2 text-orange-600">{formatCurrency(d.total_debt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Vehicles Tab */}
          {activeTab === 'vehicles' && vehiclesData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Status Distribution */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">توزيع الحالات</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={vehiclesData.statusDistribution || []} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={40} outerRadius={70}>
                        {(vehiclesData.statusDistribution || []).map((entry, i) => (
                          <Cell key={i} fill={entry.status === 'available' ? '#10B981' : entry.status === 'assigned' ? '#3B82F6' : entry.status === 'maintenance' ? '#F59E0B' : '#EF4444'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                    {(vehiclesData.statusDistribution || []).map((s, i) => (
                      <span key={i} className="text-xs flex items-center gap-1">
                        <span className={`w-3 h-3 rounded-full ${s.status === 'available' ? 'bg-green-500' : s.status === 'assigned' ? 'bg-blue-500' : s.status === 'maintenance' ? 'bg-yellow-500' : 'bg-red-500'}`}></span>
                        {s.status === 'available' ? 'متاح' : s.status === 'assigned' ? 'مخصص' : s.status === 'maintenance' ? 'صيانة' : 'غير نشط'}: {s.count}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Assignment Status */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">حالة التعيين</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <span>معينة</span>
                      <span className="text-2xl font-bold text-blue-600">{vehiclesData.assignmentStatus?.assigned || 0}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span>غير معينة</span>
                      <span className="text-2xl font-bold text-gray-600">{vehiclesData.assignmentStatus?.unassigned || 0}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div className="bg-blue-600 h-3 rounded-full" style={{ width: `${vehiclesData.assignmentStatus ? (vehiclesData.assignmentStatus.assigned / (vehiclesData.assignmentStatus.assigned + vehiclesData.assignmentStatus.unassigned) * 100) : 0}%` }}></div>
                    </div>
                  </div>
                </div>

                {/* Fleet Age */}
                <div className="bg-white border rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">عمر الأسطول</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                      <span className="text-sm">جديدة (0-2 سنة)</span>
                      <span className="font-bold text-green-600">{vehiclesData.fleetAge?.new_vehicles || 0}</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-yellow-50 rounded">
                      <span className="text-sm">متوسطة (3-5 سنوات)</span>
                      <span className="font-bold text-yellow-600">{vehiclesData.fleetAge?.medium_vehicles || 0}</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-red-50 rounded">
                      <span className="text-sm">قديمة (+5 سنوات)</span>
                      <span className="font-bold text-red-600">{vehiclesData.fleetAge?.old_vehicles || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Brand Distribution */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4">توزيع حسب الماركة</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={vehiclesData.brandDistribution?.slice(0, 8) || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="brand" type="category" tick={{ fontSize: 10 }} width={80} />
                    <Tooltip />
                    <Bar dataKey="count" name="العدد" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Maintenance Costs */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4">أعلى تكاليف صيانة</h3>
                <div className="space-y-2">
                  {(vehiclesData.maintenanceCosts || []).slice(0, 5).map((v, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{v.plate_number}</p>
                        <p className="text-xs text-gray-500">{v.brand} {v.model}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-orange-600">{formatCurrency(v.total_maintenance)}</p>
                        <p className="text-xs text-gray-500">{v.maintenance_count} صيانة</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* KPIs Tab */}
          {activeTab === 'kpis' && kpis && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KPICard title="استخدام السائقين" value={`${kpis.driverUtilization}%`} icon={FiUsers} color="blue" />
                <KPICard title="استخدام المركبات" value={`${kpis.vehicleUtilization}%`} icon={FiTruck} color="green" />
                <KPICard title="نمو الإيرادات" value={`${kpis.revenueGrowth}%`} icon={FiTrendingUp} color={parseFloat(kpis.revenueGrowth) >= 0 ? 'green' : 'red'} />
                <KPICard title="هامش الربح" value={`${kpis.profitMargin}%`} icon={FiPercent} color="purple" />
                <KPICard title="استرداد الديون" value={`${kpis.debtRecoveryRate}%`} icon={FiTarget} color="orange" />
                <KPICard title="تحصيل المدفوعات" value={`${kpis.paymentCollectionRate}%`} icon={FiDollarSign} color="cyan" />
                <KPICard title="متوسط إيراد/سائق" value={formatCurrency(kpis.avgRevenuePerDriver)} icon={FiAward} color="indigo" />
                <KPICard title="متوسط صيانة/مركبة" value={formatCurrency(kpis.avgMaintenanceCost)} icon={FiAlertCircle} color="yellow" />
              </div>

              {/* KPI Progress Bars */}
              <div className="bg-white border rounded-xl p-4">
                <h3 className="font-semibold text-gray-800 mb-4">مؤشرات الأداء الرئيسية</h3>
                <div className="space-y-4">
                  <KPIProgress label="استخدام السائقين" value={parseFloat(kpis.driverUtilization)} color="blue" />
                  <KPIProgress label="استخدام المركبات" value={parseFloat(kpis.vehicleUtilization)} color="green" />
                  <KPIProgress label="استرداد الديون" value={parseFloat(kpis.debtRecoveryRate)} color="orange" />
                  <KPIProgress label="تحصيل المدفوعات" value={parseFloat(kpis.paymentCollectionRate)} color="cyan" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Components
const SummaryCard = ({ title, value, growth, subtitle, icon: Icon, color }) => (
  <div className={`bg-gradient-to-br from-${color}-500 to-${color}-600 rounded-xl p-4 text-white shadow-lg`}>
    <div className="flex items-center justify-between mb-2">
      <div className="bg-white/20 p-2 rounded-lg"><Icon className="w-5 h-5" /></div>
      {growth !== undefined && <GrowthBadge value={growth} />}
    </div>
    <p className="text-2xl font-bold">{value}</p>
    <p className="text-sm opacity-80">{subtitle || title}</p>
  </div>
);

const GrowthBadge = ({ value }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-white/20`}>
    {value >= 0 ? <FiTrendingUp className="w-3 h-3" /> : <FiTrendingDown className="w-3 h-3" />}
    {Math.abs(value)}%
  </span>
);

const ComparisonCard = ({ title, data }) => (
  <div className="bg-white border rounded-xl p-4">
    <h4 className="text-sm text-gray-500 mb-2">{title}</h4>
    <div className="flex items-end justify-between">
      <div>
        <p className="text-2xl font-bold text-gray-800">{formatCurrency(data?.current || 0)}</p>
        <p className="text-xs text-gray-500">الفترة الحالية</p>
      </div>
      <div className="text-right">
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${data?.change >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {data?.change >= 0 ? <FiTrendingUp className="w-3 h-3" /> : <FiTrendingDown className="w-3 h-3" />}
          {Math.abs(data?.change || 0)}%
        </span>
        <p className="text-xs text-gray-500 mt-1">vs {formatCurrency(data?.previous || 0)}</p>
      </div>
    </div>
  </div>
);

const KPICard = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white border rounded-xl p-4 text-center">
    <div className={`w-12 h-12 mx-auto mb-2 rounded-full bg-${color}-100 flex items-center justify-center`}>
      <Icon className={`w-6 h-6 text-${color}-600`} />
    </div>
    <p className="text-2xl font-bold text-gray-800">{value}</p>
    <p className="text-xs text-gray-500">{title}</p>
  </div>
);

const KPIProgress = ({ label, value, color }) => (
  <div>
    <div className="flex justify-between text-sm mb-1">
      <span className="text-gray-700">{label}</span>
      <span className={`font-semibold text-${color}-600`}>{value}%</span>
    </div>
    <div className="w-full bg-gray-200 rounded-full h-2">
      <div className={`bg-${color}-500 h-2 rounded-full transition-all`} style={{ width: `${Math.min(value, 100)}%` }}></div>
    </div>
  </div>
);

export default Analytics;
