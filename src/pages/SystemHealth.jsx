import { useState, useEffect } from 'react';
import { 
  FiCheckCircle, FiXCircle, FiAlertTriangle, FiRefreshCw, 
  FiServer, FiDatabase, FiUsers, FiTruck, FiDollarSign,
  FiFileText, FiShield, FiBell, FiSettings, FiActivity,
  FiClock, FiHardDrive, FiCpu, FiWifi
} from 'react-icons/fi';
import api from '../services/api';

const SystemHealth = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [healthData, setHealthData] = useState(null);
  const [apiTests, setApiTests] = useState([]);
  const [lastCheck, setLastCheck] = useState(null);

  // قائمة الـ APIs للفحص
  const apiEndpoints = [
    { name: 'السائقين', endpoint: '/drivers', icon: FiUsers, category: 'core' },
    { name: 'المركبات', endpoint: '/vehicles', icon: FiTruck, category: 'core' },
    { name: 'المدفوعات', endpoint: '/payments', icon: FiDollarSign, category: 'finance' },
    { name: 'الديون', endpoint: '/debts', icon: FiFileText, category: 'finance' },
    { name: 'التمليك', endpoint: '/ownership', icon: FiFileText, category: 'finance' },
    { name: 'التأمين', endpoint: '/insurance', icon: FiShield, category: 'documents' },
    { name: 'الرخص', endpoint: '/licenses', icon: FiFileText, category: 'documents' },
    { name: 'الصيانة', endpoint: '/maintenance', icon: FiSettings, category: 'operations' },
    { name: 'المصروفات', endpoint: '/expenses', icon: FiDollarSign, category: 'finance' },
    { name: 'الإشعارات', endpoint: '/notifications', icon: FiBell, category: 'system' },
    { name: 'لوحة التحكم', endpoint: '/dashboard/stats', icon: FiActivity, category: 'system' },
    { name: 'التحليلات', endpoint: '/analytics/dashboard', icon: FiActivity, category: 'system' },
    { name: 'الحوادث', endpoint: '/accidents', icon: FiAlertTriangle, category: 'operations' },
    { name: 'البحث', endpoint: '/search?q=test', icon: FiActivity, category: 'system' },
  ];

  // فحص API واحد
  const testApi = async (endpoint) => {
    const startTime = Date.now();
    try {
      await api.get(endpoint);
      return {
        status: 'success',
        responseTime: Date.now() - startTime,
        error: null
      };
    } catch (error) {
      return {
        status: error.response?.status === 404 ? 'warning' : 'error',
        responseTime: Date.now() - startTime,
        error: error.response?.data?.message || error.message
      };
    }
  };

  // فحص جميع الـ APIs
  const runAllTests = async () => {
    setRefreshing(true);
    const results = [];
    
    for (const api of apiEndpoints) {
      const result = await testApi(api.endpoint);
      results.push({
        ...api,
        ...result
      });
    }
    
    setApiTests(results);
    setLastCheck(new Date());
    setRefreshing(false);
  };

  // جلب بيانات صحة النظام
  const fetchHealthData = async () => {
    try {
      // فحص الاتصال بالسيرفر
      const serverCheck = await api.get('/dashboard/stats');
      
      setHealthData({
        server: { status: 'online', message: 'السيرفر يعمل بشكل طبيعي' },
        database: { status: 'online', message: 'قاعدة البيانات متصلة' },
        stats: serverCheck.data
      });
    } catch (error) {
      setHealthData({
        server: { status: 'offline', message: error.message },
        database: { status: 'unknown', message: 'غير معروف' }
      });
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchHealthData();
      await runAllTests();
      setLoading(false);
    };
    init();
  }, []);

  // حساب الإحصائيات
  const getStats = () => {
    const total = apiTests.length;
    const success = apiTests.filter(t => t.status === 'success').length;
    const warnings = apiTests.filter(t => t.status === 'warning').length;
    const errors = apiTests.filter(t => t.status === 'error').length;
    const avgResponseTime = apiTests.length > 0 
      ? Math.round(apiTests.reduce((acc, t) => acc + t.responseTime, 0) / total)
      : 0;
    
    return { total, success, warnings, errors, avgResponseTime };
  };

  const stats = getStats();

  // تصنيف الوظائف حسب الحالة
  const categorizeFeatures = () => {
    const working = [];
    const needsWork = [];
    const notImplemented = [];

    apiTests.forEach(test => {
      if (test.status === 'success') {
        working.push(test);
      } else if (test.status === 'warning') {
        notImplemented.push(test);
      } else {
        needsWork.push(test);
      }
    });

    return { working, needsWork, notImplemented };
  };

  const { working, needsWork, notImplemented } = categorizeFeatures();

  // قائمة الميزات المقترحة للتطوير
  const suggestedFeatures = [
    { name: 'نظام الرحلات', description: 'تتبع رحلات السائقين والمركبات', priority: 'high', status: 'pending' },
    { name: 'تطبيق الجوال', description: 'تطبيق للسائقين على iOS و Android', priority: 'high', status: 'pending' },
    { name: 'نظام GPS', description: 'تتبع المركبات في الوقت الفعلي', priority: 'medium', status: 'pending' },
    { name: 'الفوترة الإلكترونية', description: 'إصدار فواتير إلكترونية معتمدة', priority: 'high', status: 'pending' },
    { name: 'التكامل مع أبشر', description: 'ربط مع منصة أبشر للتحقق', priority: 'medium', status: 'pending' },
    { name: 'نظام العقود الذكية', description: 'إدارة عقود السائقين بشكل آلي', priority: 'medium', status: 'partial' },
    { name: 'لوحة تحكم متقدمة', description: 'رسوم بيانية وتحليلات متقدمة', priority: 'low', status: 'partial' },
    { name: 'نظام الصلاحيات', description: 'إدارة صلاحيات المستخدمين', priority: 'high', status: 'partial' },
    { name: 'النسخ الاحتياطي التلقائي', description: 'نسخ احتياطي مجدول للبيانات', priority: 'high', status: 'partial' },
    { name: 'إشعارات SMS', description: 'إرسال رسائل نصية للسائقين', priority: 'medium', status: 'pending' },
  ];

  const StatusIcon = ({ status }) => {
    switch (status) {
      case 'success':
      case 'online':
        return <FiCheckCircle className="text-green-500" size={20} />;
      case 'warning':
      case 'partial':
        return <FiAlertTriangle className="text-yellow-500" size={20} />;
      case 'error':
      case 'offline':
        return <FiXCircle className="text-red-500" size={20} />;
      default:
        return <FiClock className="text-gray-400" size={20} />;
    }
  };

  const PriorityBadge = ({ priority }) => {
    const colors = {
      high: 'bg-red-100 text-red-700',
      medium: 'bg-yellow-100 text-yellow-700',
      low: 'bg-green-100 text-green-700'
    };
    const labels = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[priority]}`}>
        {labels[priority]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FiRefreshCw className="animate-spin text-4xl text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">جاري فحص النظام...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">🔍 فحص صحة النظام</h1>
          <p className="text-gray-600 mt-1">
            آخر فحص: {lastCheck ? lastCheck.toLocaleString('ar-SA') : 'لم يتم الفحص بعد'}
          </p>
        </div>
        <button
          onClick={runAllTests}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
          إعادة الفحص
        </button>
      </div>

      {/* ملخص الحالة */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FiActivity className="text-blue-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">إجمالي الوظائف</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <FiCheckCircle className="text-green-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">تعمل بشكل صحيح</p>
              <p className="text-2xl font-bold text-green-600">{stats.success}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <FiAlertTriangle className="text-yellow-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">تحتاج مراجعة</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.warnings}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-100 rounded-lg">
              <FiXCircle className="text-red-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">بها مشاكل</p>
              <p className="text-2xl font-bold text-red-600">{stats.errors}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 rounded-lg">
              <FiClock className="text-purple-600 text-xl" />
            </div>
            <div>
              <p className="text-sm text-gray-500">متوسط الاستجابة</p>
              <p className="text-2xl font-bold">{stats.avgResponseTime}ms</p>
            </div>
          </div>
        </div>
      </div>

      {/* حالة السيرفر وقاعدة البيانات */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-3 mb-4">
            <FiServer className="text-2xl text-blue-600" />
            <h2 className="text-lg font-bold">حالة السيرفر</h2>
          </div>
          <div className="flex items-center gap-3">
            <StatusIcon status={healthData?.server?.status} />
            <span className={healthData?.server?.status === 'online' ? 'text-green-600' : 'text-red-600'}>
              {healthData?.server?.message}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-3 mb-4">
            <FiDatabase className="text-2xl text-green-600" />
            <h2 className="text-lg font-bold">قاعدة البيانات</h2>
          </div>
          <div className="flex items-center gap-3">
            <StatusIcon status={healthData?.database?.status} />
            <span className={healthData?.database?.status === 'online' ? 'text-green-600' : 'text-red-600'}>
              {healthData?.database?.message}
            </span>
          </div>
        </div>
      </div>

      {/* الوظائف التي تعمل */}
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <FiCheckCircle className="text-green-500" />
          الوظائف التي تعمل بشكل صحيح ({working.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {working.map((item, index) => (
            <div key={index} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <item.icon className="text-green-600" />
              <div className="flex-1">
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-gray-500">{item.responseTime}ms</p>
              </div>
              <FiCheckCircle className="text-green-500" />
            </div>
          ))}
        </div>
      </div>

      {/* الوظائف التي تحتاج تطوير */}
      {needsWork.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <FiXCircle className="text-red-500" />
            الوظائف التي بها مشاكل ({needsWork.length})
          </h2>
          <div className="space-y-3">
            {needsWork.map((item, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
                <item.icon className="text-red-600" />
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-red-600">{item.error}</p>
                </div>
                <FiXCircle className="text-red-500" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* الميزات المقترحة للتطوير */}
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <FiActivity className="text-blue-500" />
          الميزات المقترحة للتطوير
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-right py-3 px-4">الميزة</th>
                <th className="text-right py-3 px-4">الوصف</th>
                <th className="text-right py-3 px-4">الأولوية</th>
                <th className="text-right py-3 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {suggestedFeatures.map((feature, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium">{feature.name}</td>
                  <td className="py-3 px-4 text-gray-600">{feature.description}</td>
                  <td className="py-3 px-4">
                    <PriorityBadge priority={feature.priority} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <StatusIcon status={feature.status} />
                      <span className="text-sm">
                        {feature.status === 'pending' ? 'لم يبدأ' : 
                         feature.status === 'partial' ? 'جزئي' : 'مكتمل'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* تفاصيل فحص الـ APIs */}
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <FiServer className="text-purple-500" />
          تفاصيل فحص الـ APIs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-right py-3 px-4">الوظيفة</th>
                <th className="text-right py-3 px-4">المسار</th>
                <th className="text-right py-3 px-4">التصنيف</th>
                <th className="text-right py-3 px-4">وقت الاستجابة</th>
                <th className="text-right py-3 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {apiTests.map((test, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <test.icon className="text-gray-500" />
                      <span className="font-medium">{test.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600 font-mono text-sm">{test.endpoint}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      test.category === 'core' ? 'bg-blue-100 text-blue-700' :
                      test.category === 'finance' ? 'bg-green-100 text-green-700' :
                      test.category === 'documents' ? 'bg-purple-100 text-purple-700' :
                      test.category === 'operations' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {test.category === 'core' ? 'أساسي' :
                       test.category === 'finance' ? 'مالي' :
                       test.category === 'documents' ? 'وثائق' :
                       test.category === 'operations' ? 'عمليات' : 'نظام'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-mono ${
                      test.responseTime < 100 ? 'text-green-600' :
                      test.responseTime < 500 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {test.responseTime}ms
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <StatusIcon status={test.status} />
                      {test.error && (
                        <span className="text-xs text-red-500 truncate max-w-[150px]" title={test.error}>
                          {test.error}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ملخص التوصيات */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <h2 className="text-lg font-bold mb-4">📋 ملخص التوصيات</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-medium mb-2">✅ نقاط القوة:</h3>
            <ul className="text-sm space-y-1 opacity-90">
              <li>• نظام إدارة السائقين والمركبات متكامل</li>
              <li>• نظام المدفوعات والديون يعمل بشكل جيد</li>
              <li>• نظام الإشعارات التلقائية مفعّل</li>
              <li>• واجهة مستخدم حديثة وسهلة</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium mb-2">🔧 يحتاج تطوير:</h3>
            <ul className="text-sm space-y-1 opacity-90">
              <li>• إضافة نظام تتبع GPS للمركبات</li>
              <li>• تطوير تطبيق جوال للسائقين</li>
              <li>• تفعيل إشعارات SMS</li>
              <li>• إضافة نظام الفوترة الإلكترونية</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealth;
