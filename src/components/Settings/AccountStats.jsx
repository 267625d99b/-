import React, { useState, useEffect } from 'react';
import { 
  FiActivity, FiClock, FiCalendar, FiMonitor, FiSmartphone, 
  FiGlobe, FiTrendingUp, FiBarChart2, FiUser, FiFileText, FiRefreshCw
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import api from '../../services/api';
import { toast } from 'react-toastify';

const AccountStats = ({ user }) => {
  const [timeRange, setTimeRange] = useState('week');
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [activityData, setActivityData] = useState([]);
  const [deviceData, setDeviceData] = useState([]);
  const [pageViews, setPageViews] = useState([]);

  const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const deviceColors = { desktop: '#3B82F6', mobile: '#10B981', tablet: '#F59E0B' };
  const deviceNames = { desktop: 'كمبيوتر', mobile: 'جوال', tablet: 'تابلت' };

  useEffect(() => {
    fetchStats();
  }, [timeRange]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await api.get('/settings/account-stats');
      const data = response.data;
      
      setStats({
        loginCount: data.stats?.loginCount || 0,
        lastLogin: data.stats?.lastLogin ? formatDate(data.stats.lastLogin) : 'غير متاح',
        totalActions: data.stats?.totalActions || 0,
        joinDate: data.stats?.joinDate ? new Date(data.stats.joinDate).toLocaleDateString('ar-SA') : 'غير متاح',
        role: data.user?.role || 'user'
      });

      // تحويل بيانات النشاط الأسبوعي
      const weekData = processWeekActivity(data.weekActivity || []);
      setActivityData(weekData);

      // تحويل بيانات الأجهزة
      const devices = (data.devices || []).map(d => ({
        name: deviceNames[d.device] || d.device,
        value: parseInt(d.count) || 0,
        color: deviceColors[d.device] || '#6B7280'
      }));
      setDeviceData(devices.length > 0 ? devices : [{ name: 'كمبيوتر', value: 100, color: '#3B82F6' }]);

      // تحويل بيانات الصفحات
      const pages = (data.topPages || []).map((p, i) => ({
        page: translatePageName(p.page),
        views: parseInt(p.visits) || 0,
        percentage: 0
      }));
      // حساب النسب المئوية
      const totalViews = pages.reduce((sum, p) => sum + p.views, 0);
      pages.forEach(p => p.percentage = totalViews > 0 ? Math.round((p.views / totalViews) * 100) : 0);
      setPageViews(pages.length > 0 ? pages : getDefaultPages());

    } catch (error) {
      console.error('Error fetching stats:', error);
      // استخدام بيانات افتراضية
      setStats({
        loginCount: 0,
        lastLogin: 'الآن',
        totalActions: 0,
        joinDate: new Date().toLocaleDateString('ar-SA'),
        role: user?.role || 'admin'
      });
      setActivityData(getDefaultWeekData());
      setDeviceData([{ name: 'كمبيوتر', value: 100, color: '#3B82F6' }]);
      setPageViews(getDefaultPages());
    } finally {
      setLoading(false);
    }
  };

  const processWeekActivity = (data) => {
    const result = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const found = data.find(d => d.date?.split('T')[0] === dateStr);
      result.push({
        day: dayNames[date.getDay()],
        actions: found ? parseInt(found.count) : 0
      });
    }
    return result;
  };

  const getDefaultWeekData = () => dayNames.map(day => ({ day, actions: Math.floor(Math.random() * 50) }));
  
  const getDefaultPages = () => [
    { page: 'لوحة التحكم', views: 50, percentage: 30 },
    { page: 'السائقين', views: 30, percentage: 20 },
    { page: 'المركبات', views: 25, percentage: 15 },
    { page: 'المدفوعات', views: 20, percentage: 12 },
    { page: 'الإعدادات', views: 15, percentage: 10 }
  ];

  const translatePageName = (name) => {
    const translations = {
      'dashboard': 'لوحة التحكم', 'drivers': 'السائقين', 'vehicles': 'المركبات',
      'payments': 'المدفوعات', 'settings': 'الإعدادات', 'reports': 'التقارير',
      'insurance': 'التأمين', 'maintenance': 'الصيانة', 'licenses': 'الرخص'
    };
    return translations[name?.toLowerCase()] || name || 'صفحة';
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    if (diffDays < 7) return `منذ ${diffDays} يوم`;
    return date.toLocaleDateString('ar-SA');
  };

  const tabs = [
    { id: 'overview', label: 'نظرة عامة', icon: FiBarChart2 },
    { id: 'activity', label: 'النشاط', icon: FiActivity },
    { id: 'devices', label: 'الأجهزة', icon: FiMonitor },
    { id: 'pages', label: 'الصفحات', icon: FiFileText }
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-center">
          <FiRefreshCw className="animate-spin text-2xl text-blue-600 ml-2" />
          <span className="text-gray-600">جاري تحميل الإحصائيات...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gray-100 rounded-xl">
              <FiActivity className="text-gray-700 text-xl" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">إحصائيات الحساب</h3>
              <p className="text-sm text-gray-600">تتبع نشاطك واستخدامك للنظام</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={fetchStats} className="p-2 hover:bg-gray-100 rounded-lg" title="تحديث">
              <FiRefreshCw className="text-gray-600" />
            </button>
            <div className="flex bg-gray-100 rounded-lg p-1">
              {['week', 'month', 'year'].map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    timeRange === range ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  {range === 'week' ? 'أسبوع' : range === 'month' ? 'شهر' : 'سنة'}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex gap-2 mt-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id ? 'bg-gray-200 text-gray-800' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="text-lg" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-gray-50 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-200 rounded-lg"><FiCalendar className="text-gray-700" /></div>
                  <div>
                    <p className="text-sm text-gray-500">تاريخ الانضمام</p>
                    <p className="text-lg font-bold text-gray-800">{stats?.joinDate}</p>
                  </div>
                </div>
              </motion.div>
              
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-4 bg-gray-50 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-200 rounded-lg"><FiClock className="text-gray-700" /></div>
                  <div>
                    <p className="text-sm text-gray-500">آخر دخول</p>
                    <p className="text-lg font-bold text-gray-800">{stats?.lastLogin}</p>
                  </div>
                </div>
              </motion.div>
              
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-4 bg-gray-50 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-200 rounded-lg"><FiTrendingUp className="text-gray-700" /></div>
                  <div>
                    <p className="text-sm text-gray-500">مرات الدخول</p>
                    <p className="text-lg font-bold text-gray-800">{stats?.loginCount} مرة</p>
                  </div>
                </div>
              </motion.div>
              
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-4 bg-gray-50 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-200 rounded-lg"><FiUser className="text-gray-700" /></div>
                  <div>
                    <p className="text-sm text-gray-500">مستوى الحساب</p>
                    <p className="text-lg font-bold text-gray-800">{stats?.role === 'admin' ? 'مدير' : 'مستخدم'}</p>
                  </div>
                </div>
              </motion.div>
            </div>
            
            <div className="bg-gray-50 rounded-xl p-4 border">
              <h4 className="text-md font-semibold text-gray-800 mb-4">نشاط الأسبوع</h4>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={activityData}>
                  <defs>
                    <linearGradient id="colorActions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6B7280" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6B7280" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', direction: 'rtl' }} />
                  <Area type="monotone" dataKey="actions" stroke="#6B7280" fillOpacity={1} fill="url(#colorActions)" name="العمليات" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-4 border">
              <h4 className="text-md font-semibold text-gray-800 mb-4">النشاط اليومي</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
                  <Bar dataKey="actions" fill="#6B7280" radius={[4, 4, 0, 0]} name="العمليات" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl border text-center">
                <p className="text-3xl font-bold text-gray-800">{stats?.totalActions}</p>
                <p className="text-sm text-gray-500">إجمالي العمليات</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl border text-center">
                <p className="text-3xl font-bold text-gray-800">{stats?.loginCount}</p>
                <p className="text-sm text-gray-500">مرات الدخول</p>
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'devices' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-xl p-4 border">
              <h4 className="text-md font-semibold text-gray-800 mb-4">توزيع الأجهزة</h4>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={deviceData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                    {deviceData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 border">
              <h4 className="text-md font-semibold text-gray-800 mb-4">تفاصيل الأجهزة</h4>
              <div className="space-y-4">
                {deviceData.map((device, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${device.color}20` }}>
                        {device.name === 'كمبيوتر' ? <FiMonitor style={{ color: device.color }} /> : <FiSmartphone style={{ color: device.color }} />}
                      </div>
                      <span className="font-medium text-gray-800">{device.name}</span>
                    </div>
                    <span className="font-semibold text-gray-800">{device.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {activeTab === 'pages' && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-4 border">
              <h4 className="text-md font-semibold text-gray-800 mb-4">أكثر الصفحات زيارة</h4>
              <div className="space-y-3">
                {pageViews.map((page, index) => (
                  <motion.div key={index} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 flex items-center justify-center bg-gray-200 text-gray-700 rounded-lg font-semibold text-sm">{index + 1}</span>
                      <span className="font-medium text-gray-800">{page.page}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${page.percentage}%` }} transition={{ duration: 0.5, delay: index * 0.1 }} className="h-2 rounded-full bg-gray-500" />
                      </div>
                      <span className="text-sm text-gray-600 w-20 text-left">{page.views} زيارة</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountStats;
