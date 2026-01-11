import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiPrinter, FiFileText, FiLayout, FiSettings, FiEye,
  FiSave, FiDownload, FiUpload, FiPlus, FiEdit2, FiTrash2,
  FiCheck, FiX, FiCopy, FiImage, FiType, FiGrid,
  FiAlignLeft, FiAlignCenter, FiAlignRight, FiMaximize2,
  FiMinimize2, FiRotateCw, FiRefreshCw, FiLayers
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const AdvancedPrintSettings = () => {
  const [activeTab, setActiveTab] = useState('templates');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // قوالب الطباعة
  const [templates, setTemplates] = useState([]);

  // إعدادات الطباعة
  const [printSettings, setPrintSettings] = useState({
    paper_size: 'A4',
    orientation: 'portrait',
    margins: { top: 20, right: 15, bottom: 20, left: 15 },
    quality: 'high',
    color_mode: 'color',
    default_copies: 1,
    duplex: false,
    default_printer: ''
  });

  // إعدادات الترويسة والتذييل
  const [headerFooter, setHeaderFooter] = useState({
    header_enabled: true,
    header_first_page_different: false,
    header_content: '',
    footer_enabled: true,
    footer_content: '',
    page_numbers: true,
    page_number_format: 'arabic',
    page_number_position: 'center',
    show_date: true,
    show_time: false,
    show_username: false
  });

  // القالب المحدد للتعديل
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showEditor, setShowEditor] = useState(false);

  const tabs = [
    { id: 'templates', label: 'القوالب', icon: FiFileText },
    { id: 'settings', label: 'إعدادات الطباعة', icon: FiSettings },
    { id: 'header-footer', label: 'الترويسة والتذييل', icon: FiLayout },
    { id: 'editor', label: 'محرر القوالب', icon: FiLayers }
  ];

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/print');
      if (res.data) {
        if (res.data.templates) setTemplates(res.data.templates);
        if (res.data.settings?.printSettings) setPrintSettings(res.data.settings.printSettings);
        if (res.data.settings?.headerFooter) setHeaderFooter(res.data.settings.headerFooter);
      }
    } catch (error) {
      console.log('Using default settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // حفظ الإعدادات
      await api.put('/settings/print', {
        settings: { printSettings, headerFooter }
      });
      toast.success('تم حفظ إعدادات الطباعة');
    } catch (error) {
      toast.error('خطأ في الحفظ');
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
            <FiPrinter className="text-purple-600" />
            إعدادات الطباعة المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">تخصيص قوالب الطباعة وإعداداتها</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 disabled:bg-gray-300"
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
                ? 'bg-white shadow-md text-purple-600 font-bold'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <TemplatesTab
          templates={templates}
          setTemplates={setTemplates}
          onPreview={(t) => { setSelectedTemplate(t); setShowPreview(true); }}
          onEdit={(t) => { setSelectedTemplate(t); setShowEditor(true); }}
        />
      )}

      {/* Print Settings Tab */}
      {activeTab === 'settings' && (
        <PrintSettingsTab
          settings={printSettings}
          setSettings={setPrintSettings}
        />
      )}

      {/* Header Footer Tab */}
      {activeTab === 'header-footer' && (
        <HeaderFooterTab
          settings={headerFooter}
          setSettings={setHeaderFooter}
        />
      )}

      {/* Editor Tab */}
      {activeTab === 'editor' && (
        <TemplateEditorTab
          templates={templates}
          selectedTemplate={selectedTemplate}
          setSelectedTemplate={setSelectedTemplate}
        />
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && selectedTemplate && (
          <PreviewModal
            template={selectedTemplate}
            onClose={() => setShowPreview(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};


// Templates Tab
const TemplatesTab = ({ templates = [], setTemplates, onPreview, onEdit }) => {
  const [filter, setFilter] = useState('all');
  const fileInputRef = useRef(null);

  const templateTypes = [
    { id: 'all', name: 'الكل' },
    { id: 'invoice', name: 'الفواتير' },
    { id: 'receipt', name: 'الإيصالات' },
    { id: 'contract', name: 'العقود' },
    { id: 'report', name: 'التقارير' }
  ];

  // التأكد من أن templates هو array
  const safeTemplates = Array.isArray(templates) ? templates : [];
  
  const filteredTemplates = filter === 'all'
    ? safeTemplates
    : safeTemplates.filter(t => t.type === filter);

  const handleSetDefault = (id, type) => {
    setTemplates(prev => {
      const arr = Array.isArray(prev) ? prev : [];
      return arr.map(t => ({
        ...t,
        isDefault: t.type === type ? t.id === id : t.isDefault
      }));
    });
    toast.success('تم تعيين القالب كافتراضي');
  };

  const handleDuplicate = (template) => {
    const newTemplate = {
      ...template,
      id: Date.now(),
      name: `${template.name} (نسخة)`,
      isDefault: false
    };
    setTemplates(prev => {
      const arr = Array.isArray(prev) ? prev : [];
      return [...arr, newTemplate];
    });
    toast.success('تم نسخ القالب');
  };

  const handleDelete = (id) => {
    const template = safeTemplates.find(t => t.id === id);
    if (template?.isDefault) {
      toast.error('لا يمكن حذف القالب الافتراضي');
      return;
    }
    if (confirm('هل أنت متأكد من حذف هذا القالب؟')) {
      setTemplates(prev => {
        const arr = Array.isArray(prev) ? prev : [];
        return arr.filter(t => t.id !== id);
      });
      toast.success('تم حذف القالب');
    }
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // محاكاة استيراد القالب
    toast.success('تم استيراد القالب');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Filter & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {templateTypes.map(type => (
            <button
              key={type.id}
              onClick={() => setFilter(type.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filter === type.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {type.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
          >
            <FiUpload /> استيراد
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.template"
            onChange={handleImport}
            className="hidden"
          />
          <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2">
            <FiPlus /> قالب جديد
          </button>
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map(template => (
          <div
            key={template.id}
            className="bg-white rounded-xl border overflow-hidden hover:shadow-lg transition-shadow"
          >
            {/* Preview Image */}
            <div className="h-40 bg-gray-100 flex items-center justify-center relative group">
              <FiFileText className="w-16 h-16 text-gray-300" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => onPreview(template)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title="معاينة"
                >
                  <FiEye className="w-5 h-5" />
                </button>
                <button
                  onClick={() => onEdit(template)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title="تعديل"
                >
                  <FiEdit2 className="w-5 h-5" />
                </button>
              </div>
              {template.isDefault && (
                <span className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs rounded-full">
                  افتراضي
                </span>
              )}
            </div>

            {/* Info */}
            <div className="p-4">
              <h4 className="font-bold text-gray-800">{template.name}</h4>
              <p className="text-sm text-gray-500">
                {templateTypes.find(t => t.id === template.type)?.name}
              </p>

              <div className="flex gap-2 mt-4">
                {!template.isDefault && (
                  <button
                    onClick={() => handleSetDefault(template.id, template.type)}
                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
                  >
                    تعيين كافتراضي
                  </button>
                )}
                <button
                  onClick={() => handleDuplicate(template)}
                  className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  title="نسخ"
                >
                  <FiCopy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    const data = JSON.stringify(template, null, 2);
                    const blob = new Blob([data], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${template.name}.json`;
                    a.click();
                  }}
                  className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  title="تصدير"
                >
                  <FiDownload className="w-4 h-4" />
                </button>
                {!template.isDefault && (
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                    title="حذف"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};


// Print Settings Tab
const PrintSettingsTab = ({ settings, setSettings }) => {
  const paperSizes = [
    { id: 'A4', name: 'A4 (210 × 297 مم)', width: 210, height: 297 },
    { id: 'A5', name: 'A5 (148 × 210 مم)', width: 148, height: 210 },
    { id: 'Letter', name: 'Letter (216 × 279 مم)', width: 216, height: 279 },
    { id: 'Legal', name: 'Legal (216 × 356 مم)', width: 216, height: 356 },
    { id: 'custom', name: 'مخصص', width: 0, height: 0 }
  ];

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const updateMargin = (side, value) => {
    setSettings(prev => ({
      ...prev,
      margins: { ...prev.margins, [side]: parseInt(value) || 0 }
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Paper Size */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiMaximize2 className="text-purple-600" />
          حجم الورق
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {paperSizes.map(size => (
            <button
              key={size.id}
              onClick={() => updateSetting('paper_size', size.id)}
              className={`p-4 rounded-xl border-2 transition-all ${
                settings.paper_size === size.id
                  ? 'border-purple-600 bg-purple-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-center">
                <div className={`w-8 h-10 mx-auto mb-2 border-2 rounded ${
                  settings.paper_size === size.id ? 'border-purple-600' : 'border-gray-300'
                }`} />
                <p className="font-medium text-sm">{size.id}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Orientation */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiRotateCw className="text-blue-600" />
          اتجاه الصفحة
        </h3>
        <div className="flex gap-4">
          <button
            onClick={() => updateSetting('orientation', 'portrait')}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              settings.orientation === 'portrait'
                ? 'border-blue-600 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <div className={`w-12 h-16 border-2 rounded ${
                settings.orientation === 'portrait' ? 'border-blue-600' : 'border-gray-300'
              }`} />
              <span className="font-medium">عمودي</span>
            </div>
          </button>
          <button
            onClick={() => updateSetting('orientation', 'landscape')}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              settings.orientation === 'landscape'
                ? 'border-blue-600 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <div className={`w-16 h-12 border-2 rounded ${
                settings.orientation === 'landscape' ? 'border-blue-600' : 'border-gray-300'
              }`} />
              <span className="font-medium">أفقي</span>
            </div>
          </button>
        </div>
      </div>

      {/* Margins */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiMinimize2 className="text-green-600" />
          الهوامش (مم)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['top', 'right', 'bottom', 'left'].map(side => (
            <div key={side}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {side === 'top' && 'أعلى'}
                {side === 'right' && 'يمين'}
                {side === 'bottom' && 'أسفل'}
                {side === 'left' && 'يسار'}
              </label>
              <input
                type="number"
                value={settings.margins[side]}
                onChange={(e) => updateMargin(side, e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                min="0"
                max="50"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Other Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quality */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">جودة الطباعة</h3>
          <select
            value={settings.quality}
            onChange={(e) => updateSetting('quality', e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
          >
            <option value="draft">مسودة (سريع)</option>
            <option value="normal">عادي</option>
            <option value="high">عالي</option>
            <option value="best">أفضل جودة</option>
          </select>
        </div>

        {/* Color Mode */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">وضع الألوان</h3>
          <div className="flex gap-3">
            <button
              onClick={() => updateSetting('color_mode', 'color')}
              className={`flex-1 px-4 py-3 rounded-lg font-medium ${
                settings.color_mode === 'color'
                  ? 'bg-gradient-to-r from-red-500 via-green-500 to-blue-500 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              ألوان
            </button>
            <button
              onClick={() => updateSetting('color_mode', 'grayscale')}
              className={`flex-1 px-4 py-3 rounded-lg font-medium ${
                settings.color_mode === 'grayscale'
                  ? 'bg-gray-800 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              أبيض وأسود
            </button>
          </div>
        </div>

        {/* Default Copies */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">عدد النسخ الافتراضي</h3>
          <input
            type="number"
            value={settings.default_copies}
            onChange={(e) => updateSetting('default_copies', parseInt(e.target.value) || 1)}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            min="1"
            max="99"
          />
        </div>

        {/* Duplex */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">طباعة على الوجهين</h3>
          <button
            onClick={() => updateSetting('duplex', !settings.duplex)}
            className={`w-full px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 ${
              settings.duplex
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {settings.duplex ? <FiCheck /> : <FiX />}
            {settings.duplex ? 'مفعّل' : 'معطّل'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// Header Footer Tab
const HeaderFooterTab = ({ settings, setSettings }) => {
  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const pageNumberFormats = [
    { id: 'arabic', name: 'عربي (١، ٢، ٣)', example: '١' },
    { id: 'english', name: 'إنجليزي (1, 2, 3)', example: '1' },
    { id: 'roman', name: 'روماني (I, II, III)', example: 'I' },
    { id: 'text', name: 'نصي (صفحة 1 من 5)', example: 'صفحة 1 من 5' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header Settings */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FiLayout className="text-purple-600" />
            الترويسة
          </h3>
          <button
            onClick={() => updateSetting('header_enabled', !settings.header_enabled)}
            className={`px-4 py-2 rounded-lg font-medium ${
              settings.header_enabled
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {settings.header_enabled ? 'مفعّلة' : 'معطّلة'}
          </button>
        </div>

        {settings.header_enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">محتوى الترويسة</label>
              <textarea
                value={settings.header_content}
                onChange={(e) => updateSetting('header_content', e.target.value)}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500"
                rows={3}
                placeholder="أدخل نص الترويسة... يمكنك استخدام {company_name}, {date}, {page}"
              />
            </div>

            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={settings.header_first_page_different}
                onChange={(e) => updateSetting('header_first_page_different', e.target.checked)}
                className="w-5 h-5 text-purple-600 rounded"
              />
              <span>ترويسة مختلفة للصفحة الأولى</span>
            </label>
          </div>
        )}
      </div>

      {/* Footer Settings */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FiLayout className="text-blue-600 rotate-180" />
            التذييل
          </h3>
          <button
            onClick={() => updateSetting('footer_enabled', !settings.footer_enabled)}
            className={`px-4 py-2 rounded-lg font-medium ${
              settings.footer_enabled
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {settings.footer_enabled ? 'مفعّل' : 'معطّل'}
          </button>
        </div>

        {settings.footer_enabled && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">محتوى التذييل</label>
              <textarea
                value={settings.footer_content}
                onChange={(e) => updateSetting('footer_content', e.target.value)}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500"
                rows={2}
                placeholder="أدخل نص التذييل..."
              />
            </div>
          </div>
        )}
      </div>

      {/* Page Numbers */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">ترقيم الصفحات</h3>
          <button
            onClick={() => updateSetting('page_numbers', !settings.page_numbers)}
            className={`px-4 py-2 rounded-lg font-medium ${
              settings.page_numbers
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {settings.page_numbers ? 'مفعّل' : 'معطّل'}
          </button>
        </div>

        {settings.page_numbers && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">تنسيق الأرقام</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {pageNumberFormats.map(format => (
                  <button
                    key={format.id}
                    onClick={() => updateSetting('page_number_format', format.id)}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      settings.page_number_format === format.id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <p className="text-lg font-bold mb-1">{format.example}</p>
                    <p className="text-xs text-gray-500">{format.name}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">موضع الأرقام</label>
              <div className="flex gap-3">
                {[
                  { id: 'left', icon: FiAlignLeft, label: 'يسار' },
                  { id: 'center', icon: FiAlignCenter, label: 'وسط' },
                  { id: 'right', icon: FiAlignRight, label: 'يمين' }
                ].map(pos => (
                  <button
                    key={pos.id}
                    onClick={() => updateSetting('page_number_position', pos.id)}
                    className={`flex-1 p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
                      settings.page_number_position === pos.id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <pos.icon className="w-5 h-5" />
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Additional Info */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">معلومات إضافية</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.show_date}
              onChange={(e) => updateSetting('show_date', e.target.checked)}
              className="w-5 h-5 text-purple-600 rounded"
            />
            <div>
              <span className="font-medium">التاريخ</span>
              <p className="text-xs text-gray-500">عرض تاريخ الطباعة</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.show_time}
              onChange={(e) => updateSetting('show_time', e.target.checked)}
              className="w-5 h-5 text-purple-600 rounded"
            />
            <div>
              <span className="font-medium">الوقت</span>
              <p className="text-xs text-gray-500">عرض وقت الطباعة</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.show_username}
              onChange={(e) => updateSetting('show_username', e.target.checked)}
              className="w-5 h-5 text-purple-600 rounded"
            />
            <div>
              <span className="font-medium">اسم المستخدم</span>
              <p className="text-xs text-gray-500">عرض من قام بالطباعة</p>
            </div>
          </label>
        </div>
      </div>
    </motion.div>
  );
};


// Template Editor Tab
const TemplateEditorTab = ({ templates = [], selectedTemplate, setSelectedTemplate }) => {
  const [elements, setElements] = useState([
    { id: 1, type: 'logo', x: 20, y: 20, width: 100, height: 50 },
    { id: 2, type: 'text', x: 150, y: 30, content: 'اسم الشركة', fontSize: 24, fontWeight: 'bold' },
    { id: 3, type: 'table', x: 20, y: 100, width: 560, height: 200 }
  ]);

  const [selectedElement, setSelectedElement] = useState(null);
  const [zoom, setZoom] = useState(100);
  
  // التأكد من أن templates هو array
  const safeTemplates = Array.isArray(templates) ? templates : [];

  const elementTypes = [
    { id: 'logo', name: 'الشعار', icon: FiImage },
    { id: 'text', name: 'نص', icon: FiType },
    { id: 'table', name: 'جدول', icon: FiGrid },
    { id: 'image', name: 'صورة', icon: FiImage },
    { id: 'line', name: 'خط', icon: FiMinimize2 },
    { id: 'qr', name: 'QR Code', icon: FiGrid }
  ];

  const addElement = (type) => {
    const newElement = {
      id: Date.now(),
      type,
      x: 50,
      y: 50,
      width: type === 'text' ? 200 : 100,
      height: type === 'text' ? 30 : 100,
      content: type === 'text' ? 'نص جديد' : ''
    };
    setElements(prev => [...prev, newElement]);
    setSelectedElement(newElement.id);
  };

  const deleteElement = (id) => {
    setElements(prev => prev.filter(e => e.id !== id));
    setSelectedElement(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Toolbar */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">إضافة عنصر:</span>
            {elementTypes.map(type => (
              <button
                key={type.id}
                onClick={() => addElement(type.id)}
                className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                title={type.name}
              >
                <type.icon className="w-5 h-5" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">تكبير:</span>
              <input
                type="range"
                min="50"
                max="150"
                value={zoom}
                onChange={(e) => setZoom(parseInt(e.target.value))}
                className="w-24"
              />
              <span className="text-sm font-medium">{zoom}%</span>
            </div>

            <select
              value={selectedTemplate?.id || ''}
              onChange={(e) => {
                const t = safeTemplates.find(t => t.id === parseInt(e.target.value));
                setSelectedTemplate(t);
              }}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="">اختر قالب للتعديل</option>
              {safeTemplates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex gap-6">
        {/* Canvas */}
        <div className="flex-1 bg-gray-100 rounded-xl p-4 overflow-auto">
          <div
            className="bg-white shadow-lg mx-auto relative"
            style={{
              width: `${595 * (zoom / 100)}px`,
              height: `${842 * (zoom / 100)}px`,
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center'
            }}
          >
            {/* Grid */}
            <div className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
                backgroundSize: '20px 20px'
              }}
            />

            {/* Elements */}
            {elements.map(element => (
              <div
                key={element.id}
                onClick={() => setSelectedElement(element.id)}
                className={`absolute cursor-move ${
                  selectedElement === element.id ? 'ring-2 ring-purple-600' : ''
                }`}
                style={{
                  left: element.x,
                  top: element.y,
                  width: element.width,
                  height: element.height
                }}
              >
                {element.type === 'logo' && (
                  <div className="w-full h-full bg-gray-200 rounded flex items-center justify-center">
                    <FiImage className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                {element.type === 'text' && (
                  <div
                    className="w-full h-full flex items-center"
                    style={{ fontSize: element.fontSize, fontWeight: element.fontWeight }}
                  >
                    {element.content}
                  </div>
                )}
                {element.type === 'table' && (
                  <div className="w-full h-full border-2 border-dashed border-gray-300 rounded flex items-center justify-center">
                    <span className="text-gray-400">جدول البيانات</span>
                  </div>
                )}
                {element.type === 'qr' && (
                  <div className="w-full h-full bg-gray-200 rounded flex items-center justify-center">
                    <FiGrid className="w-8 h-8 text-gray-400" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Properties Panel */}
        <div className="w-72 bg-white rounded-xl border p-4">
          <h4 className="font-bold text-gray-800 mb-4">خصائص العنصر</h4>

          {selectedElement ? (
            <div className="space-y-4">
              {(() => {
                const element = elements.find(e => e.id === selectedElement);
                if (!element) return null;

                return (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">النوع</label>
                      <p className="text-gray-600">
                        {elementTypes.find(t => t.id === element.type)?.name}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">X</label>
                        <input
                          type="number"
                          value={element.x}
                          onChange={(e) => {
                            setElements(prev => prev.map(el =>
                              el.id === selectedElement ? { ...el, x: parseInt(e.target.value) || 0 } : el
                            ));
                          }}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Y</label>
                        <input
                          type="number"
                          value={element.y}
                          onChange={(e) => {
                            setElements(prev => prev.map(el =>
                              el.id === selectedElement ? { ...el, y: parseInt(e.target.value) || 0 } : el
                            ));
                          }}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">العرض</label>
                        <input
                          type="number"
                          value={element.width}
                          onChange={(e) => {
                            setElements(prev => prev.map(el =>
                              el.id === selectedElement ? { ...el, width: parseInt(e.target.value) || 0 } : el
                            ));
                          }}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">الارتفاع</label>
                        <input
                          type="number"
                          value={element.height}
                          onChange={(e) => {
                            setElements(prev => prev.map(el =>
                              el.id === selectedElement ? { ...el, height: parseInt(e.target.value) || 0 } : el
                            ));
                          }}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    {element.type === 'text' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">النص</label>
                          <input
                            type="text"
                            value={element.content}
                            onChange={(e) => {
                              setElements(prev => prev.map(el =>
                                el.id === selectedElement ? { ...el, content: e.target.value } : el
                              ));
                            }}
                            className="w-full px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">حجم الخط</label>
                          <input
                            type="number"
                            value={element.fontSize || 16}
                            onChange={(e) => {
                              setElements(prev => prev.map(el =>
                                el.id === selectedElement ? { ...el, fontSize: parseInt(e.target.value) || 16 } : el
                              ));
                            }}
                            className="w-full px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                      </>
                    )}

                    <button
                      onClick={() => deleteElement(selectedElement)}
                      className="w-full px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 flex items-center justify-center gap-2"
                    >
                      <FiTrash2 /> حذف العنصر
                    </button>
                  </>
                );
              })()}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">اختر عنصراً لتعديل خصائصه</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};


// Preview Modal
const PreviewModal = ({ template, onClose }) => {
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
        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800">معاينة: {template.name}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <FiX className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="p-6 bg-gray-100 overflow-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
          <div className="bg-white shadow-lg mx-auto" style={{ width: '595px', minHeight: '842px' }}>
            {/* Sample Invoice Preview */}
            <div className="p-8">
              {/* Header */}
              <div className="flex justify-between items-start mb-8">
                <div>
                  <div className="w-24 h-24 bg-gray-200 rounded-lg flex items-center justify-center">
                    <FiImage className="w-10 h-10 text-gray-400" />
                  </div>
                </div>
                <div className="text-left">
                  <h1 className="text-2xl font-bold text-gray-800">فاتورة</h1>
                  <p className="text-gray-600">رقم: INV-2024-001</p>
                  <p className="text-gray-600">التاريخ: 2024/01/15</p>
                </div>
              </div>

              {/* Company Info */}
              <div className="mb-8">
                <h2 className="font-bold text-gray-800 mb-2">ذوق الخيال لتأجير السيارات</h2>
                <p className="text-gray-600 text-sm">الرياض، المملكة العربية السعودية</p>
                <p className="text-gray-600 text-sm">هاتف: 0501234567</p>
              </div>

              {/* Table */}
              <table className="w-full mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-3 text-right">الوصف</th>
                    <th className="p-3 text-center">الكمية</th>
                    <th className="p-3 text-center">السعر</th>
                    <th className="p-3 text-left">المجموع</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="p-3">إيجار سيارة - تويوتا كامري</td>
                    <td className="p-3 text-center">30 يوم</td>
                    <td className="p-3 text-center">100 ر.س</td>
                    <td className="p-3 text-left">3,000 ر.س</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="font-bold">
                    <td colSpan="3" className="p-3 text-left">الإجمالي</td>
                    <td className="p-3 text-left">3,000 ر.س</td>
                  </tr>
                </tfoot>
              </table>

              {/* Footer */}
              <div className="text-center text-gray-500 text-sm">
                <p>شكراً لتعاملكم معنا</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            إغلاق
          </button>
          <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2">
            <FiPrinter /> طباعة
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AdvancedPrintSettings;