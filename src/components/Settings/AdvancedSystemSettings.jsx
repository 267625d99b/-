import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSettings, FiMonitor, FiZap, FiDownload, FiUpload,
  FiAlertTriangle, FiTrash2, FiSave, FiRefreshCw,
  FiGlobe, FiClock, FiType, FiLayout, FiDatabase,
  FiImage, FiList, FiToggleLeft, FiToggleRight, FiArchive,
  FiShield, FiUsers, FiFileText
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useSystemSettings } from '../../contexts/SystemSettingsContext';
import api from '../../services/api';

const AdvancedSystemSettings = () => {
  const { settings: globalSettings, updateSettings: updateGlobalSettings } = useSystemSettings();
  const [activeTab, setActiveTab] = useState('display');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // إعدادات العرض
  const [displaySettings, setDisplaySettings] = useState({
    font_size: 'medium',
    density: 'normal',
    number_format: 'arabic',
    date_format: 'hijri',
    time_format: '12',
    timezone: 'Asia/Riyadh',
    language: 'ar',
    direction: 'rtl',
    animations: true
  });

  // إعدادات الأداء
  const [performanceSettings, setPerformanceSettings] = useState({
    cache_enabled: true,
    lazy_loading: true,
    items_per_page: 25,
    auto_refresh: true,
    refresh_interval: 60,
    image_compression: true,
    data_saver: false
  });

  // إعدادات التصدير
  const [exportOptions, setExportOptions] = useState({
    system_settings: true,
    themes: true,
    branding: true,
    print_templates: true,
    roles: true,
    users: false
  });

  const [showResetModal, setShowResetModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importData, setImportData] = useState(null);

  const tabs = [
    { id: 'display', label: 'إعدادات العرض', icon: FiMonitor },
    { id: 'performance', label: 'الأداء', icon: FiZap },
    { id: 'export', label: 'تصدير/استيراد', icon: FiDownload },
    { id: 'danger', label: 'منطقة الخطر', icon: FiAlertTriangle }
  ];

  useEffect(() => {
    loadSettings();
  }, []);

  // تحميل الإعدادات من الـ Context
  useEffect(() => {
    if (globalSettings) {
      setDisplaySettings(prev => ({ ...prev, ...globalSettings }));
    }
  }, [globalSettings]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      // جلب الإعدادات من السيرفر
      const res = await api.get('/settings/system');
      if (res.data) {
        if (res.data.display) setDisplaySettings(prev => ({ ...prev, ...res.data.display }));
        if (res.data.performance) setPerformanceSettings(prev => ({ ...prev, ...res.data.performance }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      // fallback to localStorage
      const saved = localStorage.getItem('systemSettings');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.display) setDisplaySettings(data.display);
        if (data.performance) setPerformanceSettings(data.performance);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // حفظ في السيرفر
      await api.put('/settings/system', {
        display: displaySettings,
        performance: performanceSettings
      });
      
      // حفظ في localStorage كـ backup
      localStorage.setItem('systemSettings', JSON.stringify({
        display: displaySettings,
        performance: performanceSettings
      }));
      
      // تحديث الـ Context لتطبيق الإعدادات فوراً على كامل التطبيق
      updateGlobalSettings({
        ...displaySettings,
        ...performanceSettings
      });
      
      toast.success('تم حفظ وتطبيق إعدادات النظام');
    } catch (error) {
      console.error('خطأ في حفظ الإعدادات:', error);
      
      // محاولة الحفظ في localStorage فقط إذا فشل السيرفر
      try {
        localStorage.setItem('systemSettings', JSON.stringify({
          display: displaySettings,
          performance: performanceSettings
        }));
        
        updateGlobalSettings({
          ...displaySettings,
          ...performanceSettings
        });
        
        toast.warning('تم حفظ الإعدادات محلياً (السيرفر غير متصل)');
      } catch (localError) {
        toast.error('خطأ في الحفظ: ' + (error.response?.data?.message || error.message));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiSettings className="text-gray-600" />
            إعدادات النظام المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">تخصيص سلوك النظام والأداء</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 flex items-center gap-2 disabled:bg-gray-300"
        >
          {saving ? <FiRefreshCw className="animate-spin" /> : <FiSave />}
          حفظ التغييرات
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? tab.id === 'danger' 
                  ? 'bg-red-500 text-white font-bold'
                  : 'bg-white shadow-md text-gray-800 font-bold'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Display Settings Tab */}
      {activeTab === 'display' && (
        <DisplaySettingsTab
          settings={displaySettings}
          setSettings={setDisplaySettings}
        />
      )}

      {/* Performance Settings Tab */}
      {activeTab === 'performance' && (
        <PerformanceSettingsTab
          settings={performanceSettings}
          setSettings={setPerformanceSettings}
        />
      )}

      {/* Export/Import Tab */}
      {activeTab === 'export' && (
        <ExportImportTab
          exportOptions={exportOptions}
          setExportOptions={setExportOptions}
          onImport={(data) => { setImportData(data); setShowImportModal(true); }}
        />
      )}

      {/* Danger Zone Tab */}
      {activeTab === 'danger' && (
        <DangerZoneTab onReset={() => setShowResetModal(true)} />
      )}

      {/* Reset Modal */}
      <AnimatePresence>
        {showResetModal && (
          <ResetModal onClose={() => setShowResetModal(false)} />
        )}
      </AnimatePresence>

      {/* Import Modal */}
      <AnimatePresence>
        {showImportModal && importData && (
          <ImportPreviewModal
            data={importData}
            onClose={() => { setShowImportModal(false); setImportData(null); }}
            onConfirm={() => {
              toast.success('تم استيراد الإعدادات بنجاح');
              setShowImportModal(false);
              setImportData(null);
              loadSettings();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};


// Display Settings Tab
const DisplaySettingsTab = ({ settings, setSettings }) => {
  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const fontSizes = [
    { id: 'small', name: 'صغير', size: '14px' },
    { id: 'medium', name: 'متوسط', size: '16px' },
    { id: 'large', name: 'كبير', size: '18px' }
  ];

  const densities = [
    { id: 'compact', name: 'مضغوط', desc: 'عرض أكثر محتوى' },
    { id: 'normal', name: 'عادي', desc: 'توازن مثالي' },
    { id: 'comfortable', name: 'مريح', desc: 'مساحات أكبر' }
  ];

  const dateFormats = [
    { id: 'hijri', name: 'هجري', example: '١٤٤٥/٠٧/١٥' },
    { id: 'gregorian', name: 'ميلادي', example: '2024/01/25' },
    { id: 'mixed', name: 'مختلط', example: '25 يناير 2024' }
  ];

  const timezones = [
    { id: 'Asia/Riyadh', name: 'الرياض (GMT+3)' },
    { id: 'Asia/Dubai', name: 'دبي (GMT+4)' },
    { id: 'Asia/Kuwait', name: 'الكويت (GMT+3)' },
    { id: 'Africa/Cairo', name: 'القاهرة (GMT+2)' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Font Size */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiType className="text-blue-600" />
          حجم الخط
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {fontSizes.map(size => (
            <button
              key={size.id}
              onClick={() => updateSetting('font_size', size.id)}
              className={`p-4 rounded-xl border-2 transition-all ${
                settings.font_size === size.id
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <p style={{ fontSize: size.size }} className="font-bold mb-1">{size.name}</p>
              <p className="text-xs text-gray-500">{size.size}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Density */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiLayout className="text-purple-600" />
          كثافة العرض
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {densities.map(density => (
            <button
              key={density.id}
              onClick={() => updateSetting('density', density.id)}
              className={`p-4 rounded-xl border-2 transition-all text-right ${
                settings.density === density.id
                  ? 'border-purple-600 bg-purple-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <p className="font-bold mb-1">{density.name}</p>
              <p className="text-xs text-gray-500">{density.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Number Format */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">عرض الأرقام</h3>
        <div className="flex gap-4">
          <button
            onClick={() => updateSetting('number_format', 'arabic')}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              settings.number_format === 'arabic'
                ? 'border-green-600 bg-green-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <p className="text-2xl font-bold mb-1">١٢٣٤٥</p>
            <p className="text-sm text-gray-600">أرقام عربية</p>
          </button>
          <button
            onClick={() => updateSetting('number_format', 'english')}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              settings.number_format === 'english'
                ? 'border-green-600 bg-green-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <p className="text-2xl font-bold mb-1">12345</p>
            <p className="text-sm text-gray-600">أرقام إنجليزية</p>
          </button>
        </div>
      </div>

      {/* Date & Time Format */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiGlobe className="text-orange-600" />
            تنسيق التاريخ
          </h3>
          <div className="space-y-3">
            {dateFormats.map(format => (
              <button
                key={format.id}
                onClick={() => updateSetting('date_format', format.id)}
                className={`w-full p-3 rounded-lg border-2 flex items-center justify-between ${
                  settings.date_format === format.id
                    ? 'border-orange-600 bg-orange-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <span className="font-medium">{format.name}</span>
                <span className="text-sm text-gray-500">{format.example}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiClock className="text-teal-600" />
            تنسيق الوقت
          </h3>
          <div className="space-y-3">
            <button
              onClick={() => updateSetting('time_format', '12')}
              className={`w-full p-3 rounded-lg border-2 flex items-center justify-between ${
                settings.time_format === '12'
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="font-medium">12 ساعة</span>
              <span className="text-sm text-gray-500">02:30 م</span>
            </button>
            <button
              onClick={() => updateSetting('time_format', '24')}
              className={`w-full p-3 rounded-lg border-2 flex items-center justify-between ${
                settings.time_format === '24'
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="font-medium">24 ساعة</span>
              <span className="text-sm text-gray-500">14:30</span>
            </button>
          </div>
        </div>
      </div>

      {/* Timezone */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">المنطقة الزمنية</h3>
        <select
          value={settings.timezone}
          onChange={(e) => updateSetting('timezone', e.target.value)}
          className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          {timezones.map(tz => (
            <option key={tz.id} value={tz.id}>{tz.name}</option>
          ))}
        </select>
      </div>

      {/* Language & Direction */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">اللغة</h3>
          <div className="flex gap-3">
            <button
              onClick={() => updateSetting('language', 'ar')}
              className={`flex-1 p-3 rounded-lg border-2 ${
                settings.language === 'ar'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200'
              }`}
            >
              العربية
            </button>
            <button
              onClick={() => updateSetting('language', 'en')}
              className={`flex-1 p-3 rounded-lg border-2 ${
                settings.language === 'en'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">اتجاه الواجهة</h3>
          <div className="flex gap-3">
            <button
              onClick={() => updateSetting('direction', 'rtl')}
              className={`flex-1 p-3 rounded-lg border-2 ${
                settings.direction === 'rtl'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200'
              }`}
            >
              يمين لليسار (RTL)
            </button>
            <button
              onClick={() => updateSetting('direction', 'ltr')}
              className={`flex-1 p-3 rounded-lg border-2 ${
                settings.direction === 'ltr'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200'
              }`}
            >
              يسار لليمين (LTR)
            </button>
          </div>
        </div>
      </div>

      {/* Animations */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800">الرسوم المتحركة</h3>
            <p className="text-sm text-gray-500">تفعيل التأثيرات الحركية في الواجهة</p>
          </div>
          <button
            onClick={() => updateSetting('animations', !settings.animations)}
            className={`p-2 rounded-lg ${
              settings.animations
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.animations ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
};


// Performance Settings Tab
const PerformanceSettingsTab = ({ settings, setSettings }) => {
  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const itemsPerPageOptions = [10, 25, 50, 100];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Cache */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiDatabase className="text-blue-600" />
              التخزين المؤقت (Cache)
            </h3>
            <p className="text-sm text-gray-500">تسريع تحميل البيانات المتكررة</p>
          </div>
          <button
            onClick={() => updateSetting('cache_enabled', !settings.cache_enabled)}
            className={`p-2 rounded-lg ${
              settings.cache_enabled
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.cache_enabled ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
        {settings.cache_enabled && (
          <button
            onClick={() => {
              localStorage.removeItem('cache');
              toast.success('تم مسح التخزين المؤقت');
            }}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
          >
            مسح التخزين المؤقت
          </button>
        )}
      </div>

      {/* Lazy Loading */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiImage className="text-purple-600" />
              تحميل الصور الكسول
            </h3>
            <p className="text-sm text-gray-500">تحميل الصور عند الحاجة فقط لتوفير البيانات</p>
          </div>
          <button
            onClick={() => updateSetting('lazy_loading', !settings.lazy_loading)}
            className={`p-2 rounded-lg ${
              settings.lazy_loading
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.lazy_loading ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
      </div>

      {/* Items Per Page */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiList className="text-orange-600" />
          عدد العناصر في الصفحة
        </h3>
        <div className="flex gap-3">
          {itemsPerPageOptions.map(num => (
            <button
              key={num}
              onClick={() => updateSetting('items_per_page', num)}
              className={`flex-1 p-3 rounded-lg border-2 font-bold ${
                settings.items_per_page === num
                  ? 'border-orange-600 bg-orange-50 text-orange-600'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* Auto Refresh */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiRefreshCw className="text-teal-600" />
              تحديث تلقائي للبيانات
            </h3>
            <p className="text-sm text-gray-500">تحديث البيانات تلقائياً في الخلفية</p>
          </div>
          <button
            onClick={() => updateSetting('auto_refresh', !settings.auto_refresh)}
            className={`p-2 rounded-lg ${
              settings.auto_refresh
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.auto_refresh ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
        {settings.auto_refresh && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">فترة التحديث (بالثواني)</label>
            <select
              value={settings.refresh_interval}
              onChange={(e) => updateSetting('refresh_interval', parseInt(e.target.value))}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500"
            >
              <option value={30}>30 ثانية</option>
              <option value={60}>دقيقة</option>
              <option value={120}>دقيقتين</option>
              <option value={300}>5 دقائق</option>
            </select>
          </div>
        )}
      </div>

      {/* Image Compression */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiImage className="text-pink-600" />
              ضغط الصور التلقائي
            </h3>
            <p className="text-sm text-gray-500">ضغط الصور المرفوعة لتوفير المساحة</p>
          </div>
          <button
            onClick={() => updateSetting('image_compression', !settings.image_compression)}
            className={`p-2 rounded-lg ${
              settings.image_compression
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.image_compression ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
      </div>

      {/* Data Saver */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiZap className="text-yellow-600" />
              وضع توفير البيانات
            </h3>
            <p className="text-sm text-gray-500">تقليل استهلاك البيانات (يعطل بعض الميزات)</p>
          </div>
          <button
            onClick={() => updateSetting('data_saver', !settings.data_saver)}
            className={`p-2 rounded-lg ${
              settings.data_saver
                ? 'bg-yellow-100 text-yellow-600'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {settings.data_saver ? <FiToggleRight className="w-8 h-8" /> : <FiToggleLeft className="w-8 h-8" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
};


// Export/Import Tab
const ExportImportTab = ({ exportOptions, setExportOptions, onImport }) => {
  const [exporting, setExporting] = useState(false);

  const exportItems = [
    { id: 'system_settings', name: 'إعدادات النظام', icon: FiSettings },
    { id: 'themes', name: 'الثيمات والألوان', icon: FiMonitor },
    { id: 'branding', name: 'الهوية البصرية', icon: FiFileText },
    { id: 'print_templates', name: 'قوالب الطباعة', icon: FiFileText },
    { id: 'roles', name: 'الأدوار والصلاحيات', icon: FiShield },
    { id: 'users', name: 'المستخدمين', icon: FiUsers }
  ];

  const handleExport = async () => {
    setExporting(true);
    try {
      // تصدير من السيرفر
      const res = await api.get('/settings/export');
      const data = {
        exported_at: new Date().toISOString(),
        version: '2.5.0',
        options: exportOptions,
        data: res.data.data || {}
      };

      // إضافة بيانات localStorage إذا لزم الأمر
      if (exportOptions.themes) {
        data.data.themes = JSON.parse(localStorage.getItem('themeSettings') || '{}');
      }
      if (exportOptions.branding) {
        data.data.branding = JSON.parse(localStorage.getItem('brandingSettings') || '{}');
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `settings-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();

      toast.success('تم تصدير الإعدادات بنجاح');
    } catch (error) {
      toast.error('خطأ في التصدير');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        onImport(data);
      } catch (error) {
        toast.error('ملف غير صالح');
      }
    };
    reader.readAsText(file);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Export Section */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiDownload className="text-blue-600" />
          تصدير الإعدادات
        </h3>
        <p className="text-sm text-gray-500 mb-4">اختر العناصر التي تريد تصديرها</p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
          {exportItems.map(item => (
            <label
              key={item.id}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                exportOptions[item.id]
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <input
                type="checkbox"
                checked={exportOptions[item.id]}
                onChange={(e) => setExportOptions(prev => ({ ...prev, [item.id]: e.target.checked }))}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <item.icon className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium">{item.name}</span>
            </label>
          ))}
        </div>

        <button
          onClick={handleExport}
          disabled={exporting || !Object.values(exportOptions).some(v => v)}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 flex items-center justify-center gap-2"
        >
          {exporting ? <FiRefreshCw className="animate-spin" /> : <FiDownload />}
          تصدير الإعدادات المحددة
        </button>
      </div>

      {/* Import Section */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiUpload className="text-green-600" />
          استيراد الإعدادات
        </h3>
        <p className="text-sm text-gray-500 mb-4">استيراد إعدادات من ملف JSON</p>

        <label className="block w-full p-8 border-2 border-dashed border-gray-300 rounded-xl text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-all">
          <FiUpload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">اضغط لاختيار ملف أو اسحب الملف هنا</p>
          <p className="text-sm text-gray-400 mt-1">JSON فقط</p>
          <input
            type="file"
            accept=".json"
            onChange={handleImportFile}
            className="hidden"
          />
        </label>
      </div>

      {/* Import History */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiArchive className="text-purple-600" />
          سجل الاستيراد
        </h3>
        <div className="text-center py-8 text-gray-500">
          <FiArchive className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>لا يوجد سجل استيراد</p>
        </div>
      </div>
    </motion.div>
  );
};

// Danger Zone Tab
const DangerZoneTab = ({ onReset }) => {
  const [confirmText, setConfirmText] = useState('');

  const resetOptions = [
    { id: 'settings', name: 'إعادة تعيين الإعدادات', desc: 'إعادة جميع الإعدادات للقيم الافتراضية', color: 'yellow' },
    { id: 'themes', name: 'إعادة تعيين الثيمات', desc: 'حذف جميع الثيمات المخصصة', color: 'orange' },
    { id: 'cache', name: 'مسح التخزين المؤقت', desc: 'حذف جميع البيانات المؤقتة', color: 'blue' },
    { id: 'full', name: 'إعادة تعيين كاملة', desc: 'حذف جميع البيانات والإعدادات', color: 'red' }
  ];

  const handlePartialReset = async (type) => {
    const messages = {
      settings: 'هل أنت متأكد من إعادة تعيين الإعدادات؟',
      themes: 'هل أنت متأكد من حذف الثيمات المخصصة؟',
      cache: 'هل أنت متأكد من مسح التخزين المؤقت؟'
    };

    if (confirm(messages[type])) {
      try {
        switch (type) {
          case 'settings':
            await api.post('/settings/reset', { type: 'system' });
            localStorage.removeItem('systemSettings');
            toast.success('تم إعادة تعيين الإعدادات');
            break;
          case 'themes':
            localStorage.removeItem('themeSettings');
            toast.success('تم حذف الثيمات المخصصة');
            break;
          case 'cache':
            localStorage.removeItem('cache');
            toast.success('تم مسح التخزين المؤقت');
            break;
        }
      } catch (error) {
        toast.error('خطأ في إعادة التعيين');
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Warning */}
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <FiAlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-red-800">تحذير!</h4>
            <p className="text-sm text-red-700">
              العمليات في هذه المنطقة لا يمكن التراجع عنها. تأكد من عمل نسخة احتياطية قبل المتابعة.
            </p>
          </div>
        </div>
      </div>

      {/* Partial Reset Options */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">إعادة تعيين جزئي</h3>
        <div className="space-y-3">
          {resetOptions.filter(o => o.id !== 'full').map(option => (
            <div
              key={option.id}
              className={`flex items-center justify-between p-4 rounded-lg border-2 border-${option.color}-200 bg-${option.color}-50`}
            >
              <div>
                <h4 className={`font-bold text-${option.color}-800`}>{option.name}</h4>
                <p className={`text-sm text-${option.color}-600`}>{option.desc}</p>
              </div>
              <button
                onClick={() => handlePartialReset(option.id)}
                className={`px-4 py-2 bg-${option.color}-600 text-white rounded-lg hover:bg-${option.color}-700`}
              >
                تنفيذ
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Full Reset */}
      <div className="bg-white rounded-xl border-2 border-red-300 p-6">
        <h3 className="text-lg font-bold text-red-800 mb-2 flex items-center gap-2">
          <FiAlertCircle className="text-red-600" />
          إعادة تعيين كاملة
        </h3>
        <p className="text-sm text-red-600 mb-4">
          سيتم حذف جميع البيانات والإعدادات بشكل نهائي. هذا الإجراء لا يمكن التراجع عنه!
        </p>

        <div className="bg-red-100 rounded-lg p-4 mb-4">
          <p className="text-sm text-red-800 mb-2">للتأكيد، اكتب: <strong>RESET_ALL_DATA</strong></p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-4 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500"
            placeholder="اكتب نص التأكيد هنا"
            dir="ltr"
          />
        </div>

        <button
          onClick={onReset}
          disabled={confirmText !== 'RESET_ALL_DATA'}
          className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <FiTrash2 />
          إعادة تعيين النظام بالكامل
        </button>
      </div>

      {/* Reset Log */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">سجل عمليات الإعادة</h3>
        <div className="text-center py-8 text-gray-500">
          <FiArchive className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>لا توجد عمليات إعادة تعيين سابقة</p>
        </div>
      </div>
    </motion.div>
  );
};


// Reset Modal
const ResetModal = ({ onClose }) => {
  const [step, setStep] = useState(1);
  const [backupCreated, setBackupCreated] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleCreateBackup = () => {
    // إنشاء نسخة احتياطية
    const backup = {
      date: new Date().toISOString(),
      data: {
        systemSettings: localStorage.getItem('systemSettings'),
        themeSettings: localStorage.getItem('themeSettings'),
        brandingSettings: localStorage.getItem('brandingSettings')
      }
    };
    
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-before-reset-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    setBackupCreated(true);
    toast.success('تم إنشاء النسخة الاحتياطية');
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      // حذف جميع البيانات
      localStorage.clear();
      toast.success('تم إعادة تعيين النظام بنجاح');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      toast.error('خطأ في إعادة التعيين');
      setResetting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b bg-red-50">
          <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
            <FiAlertTriangle className="text-red-600" />
            إعادة تعيين النظام
          </h3>
        </div>

        <div className="p-6">
          {/* Steps */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3].map(s => (
              <div
                key={s}
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  step >= s ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > s ? <FiCheck /> : s}
              </div>
            ))}
          </div>

          {step === 1 && (
            <div className="text-center">
              <FiAlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h4 className="font-bold text-gray-800 mb-2">هل أنت متأكد؟</h4>
              <p className="text-gray-600 mb-6">سيتم حذف جميع البيانات والإعدادات بشكل نهائي.</p>
              <button
                onClick={() => setStep(2)}
                className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                نعم، متابعة
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="text-center">
              <FiDownload className="w-16 h-16 text-blue-500 mx-auto mb-4" />
              <h4 className="font-bold text-gray-800 mb-2">إنشاء نسخة احتياطية</h4>
              <p className="text-gray-600 mb-6">ننصح بإنشاء نسخة احتياطية قبل المتابعة.</p>
              <div className="space-y-3">
                <button
                  onClick={handleCreateBackup}
                  disabled={backupCreated}
                  className={`w-full px-4 py-2 rounded-lg flex items-center justify-center gap-2 ${
                    backupCreated
                      ? 'bg-green-100 text-green-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {backupCreated ? <><FiCheck /> تم إنشاء النسخة</> : <><FiDownload /> إنشاء نسخة احتياطية</>}
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {backupCreated ? 'متابعة' : 'تخطي'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="text-center">
              <FiTrash2 className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h4 className="font-bold text-gray-800 mb-2">تأكيد نهائي</h4>
              <p className="text-gray-600 mb-6">اضغط على الزر أدناه لإعادة تعيين النظام.</p>
              <button
                onClick={handleReset}
                disabled={resetting}
                className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 flex items-center justify-center gap-2"
              >
                {resetting ? <FiRefreshCw className="animate-spin" /> : <FiTrash2 />}
                {resetting ? 'جاري إعادة التعيين...' : 'إعادة تعيين الآن'}
              </button>
            </div>
          )}
        </div>

        <div className="p-4 border-t">
          <button
            onClick={onClose}
            disabled={resetting}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            إلغاء
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};


// Import Preview Modal
const ImportPreviewModal = ({ data, onClose, onConfirm }) => {
  const [importMode, setImportMode] = useState('merge'); // merge, replace

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FiUpload className="text-green-600" />
            معاينة الاستيراد
          </h3>
        </div>

        <div className="p-6 space-y-4">
          {/* File Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">
              <strong>تاريخ التصدير:</strong> {new Date(data.exported_at).toLocaleString('ar-SA')}
            </p>
            <p className="text-sm text-gray-600">
              <strong>الإصدار:</strong> {data.version}
            </p>
          </div>

          {/* Contents */}
          <div>
            <h4 className="font-medium text-gray-800 mb-2">المحتويات:</h4>
            <div className="space-y-2">
              {Object.entries(data.options || {}).filter(([_, v]) => v).map(([key]) => (
                <div key={key} className="flex items-center gap-2 text-sm">
                  <FiCheck className="text-green-600" />
                  <span>{key}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Import Mode */}
          <div>
            <h4 className="font-medium text-gray-800 mb-2">طريقة الاستيراد:</h4>
            <div className="flex gap-3">
              <button
                onClick={() => setImportMode('merge')}
                className={`flex-1 p-3 rounded-lg border-2 ${
                  importMode === 'merge'
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200'
                }`}
              >
                <p className="font-medium">دمج</p>
                <p className="text-xs text-gray-500">إضافة للإعدادات الحالية</p>
              </button>
              <button
                onClick={() => setImportMode('replace')}
                className={`flex-1 p-3 rounded-lg border-2 ${
                  importMode === 'replace'
                    ? 'border-orange-600 bg-orange-50'
                    : 'border-gray-200'
                }`}
              >
                <p className="font-medium">استبدال</p>
                <p className="text-xs text-gray-500">استبدال الإعدادات الحالية</p>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 border-t flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            إلغاء
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
          >
            <FiCheck /> تأكيد الاستيراد
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AdvancedSystemSettings;