import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiDroplet, FiSun, FiMoon, FiCheck, FiPlus, FiTrash2, 
  FiSave, FiRefreshCw, FiEye, FiEdit2, FiCopy, FiX,
  FiGrid, FiList, FiSearch, FiFilter, FiStar, FiDownload,
  FiUpload, FiImage, FiSliders, FiClock, FiMonitor,
  FiSmartphone, FiTablet, FiPrinter, FiRotateCcw, FiRotateCw,
  FiLayers, FiZap, FiSunrise, FiSunset, FiSettings
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useTheme, presetThemes } from '../../contexts/ThemeContext';

const AdvancedThemeSettings = () => {
  const { 
    currentTheme, 
    customThemes, 
    changeTheme, 
    updateThemeColors,
    saveCustomTheme,
    deleteCustomTheme,
    resetToDefault,
    loading 
  } = useTheme();

  const [activeTab, setActiveTab] = useState('gallery');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [editingColors, setEditingColors] = useState(null);
  const [colorHistory, setColorHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareThemes, setCompareThemes] = useState([null, null]);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [showDarkModeSettings, setShowDarkModeSettings] = useState(false);
  const [darkModeSettings, setDarkModeSettings] = useState({
    enabled: false,
    autoMode: 'manual',
    startTime: '18:00',
    endTime: '06:00',
    useSystemTime: false,
    transitionDuration: 300
  });

  useEffect(() => {
    if (currentTheme) {
      setEditingColors({ ...currentTheme.colors });
      setColorHistory([{ ...currentTheme.colors }]);
      setHistoryIndex(0);
    }
    
    const savedDarkMode = localStorage.getItem('darkModeSettings');
    if (savedDarkMode) {
      setDarkModeSettings(JSON.parse(savedDarkMode));
    }
  }, [currentTheme]);

  // Undo/Redo
  const handleColorChange = useCallback((colorKey, value) => {
    const updated = { ...editingColors, [colorKey]: value };
    setEditingColors(updated);
    updateThemeColors({ [colorKey]: value });
    
    const newHistory = colorHistory.slice(0, historyIndex + 1);
    newHistory.push(updated);
    setColorHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [editingColors, colorHistory, historyIndex, updateThemeColors]);

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setEditingColors(colorHistory[newIndex]);
      updateThemeColors(colorHistory[newIndex]);
    }
  };

  const redo = () => {
    if (historyIndex < colorHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setEditingColors(colorHistory[newIndex]);
      updateThemeColors(colorHistory[newIndex]);
    }
  };

  // فلترة وترتيب الثيمات
  const allThemes = [...Object.values(presetThemes), ...customThemes];
  
  const filteredThemes = allThemes.filter(theme => {
    const matchesSearch = theme.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterMode === 'all' || 
      (filterMode === 'light' && theme.mode === 'light') ||
      (filterMode === 'dark' && theme.mode === 'dark') ||
      (filterMode === 'custom' && theme.isCustom);
    return matchesSearch && matchesFilter;
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'mode') return a.mode.localeCompare(b.mode);
    return 0;
  });

  // استيراد ثيم من JSON
  const handleImportTheme = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const theme = JSON.parse(event.target.result);
        if (theme.name && theme.colors) {
          await saveCustomTheme({ ...theme, id: `custom_${Date.now()}`, isCustom: true });
          toast.success('تم استيراد الثيم بنجاح');
        } else {
          toast.error('ملف الثيم غير صالح');
        }
      } catch {
        toast.error('خطأ في قراءة الملف');
      }
    };
    reader.readAsText(file);
  };

  // تصدير ثيم
  const handleExportTheme = (theme) => {
    const data = JSON.stringify(theme, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `theme-${theme.name}.json`;
    a.click();
    toast.success('تم تصدير الثيم');
  };

  // توليد ألوان متناسقة
  const generateHarmoniousColors = (baseColor) => {
    const hex2hsl = (hex) => {
      let r = parseInt(hex.slice(1, 3), 16) / 255;
      let g = parseInt(hex.slice(3, 5), 16) / 255;
      let b = parseInt(hex.slice(5, 7), 16) / 255;
      
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h, s, l = (max + min) / 2;
      
      if (max === min) {
        h = s = 0;
      } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
          case g: h = ((b - r) / d + 2) / 6; break;
          case b: h = ((r - g) / d + 4) / 6; break;
          default: h = 0;
        }
      }
      return [h * 360, s * 100, l * 100];
    };
    
    const hsl2hex = (h, s, l) => {
      s /= 100;
      l /= 100;
      const a = s * Math.min(l, 1 - l);
      const f = n => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
      };
      return `#${f(0)}${f(8)}${f(4)}`;
    };
    
    const [h, s, l] = hex2hsl(baseColor);
    
    return {
      primary: baseColor,
      secondary: hsl2hex((h + 30) % 360, s, l),
      accent: hsl2hex((h + 180) % 360, s, l),
      success: hsl2hex(120, 60, 45),
      warning: hsl2hex(45, 90, 50),
      danger: hsl2hex(0, 70, 50),
      info: hsl2hex(200, 70, 50)
    };
  };

  // حفظ إعدادات الوضع الليلي
  const saveDarkModeSettings = () => {
    localStorage.setItem('darkModeSettings', JSON.stringify(darkModeSettings));
    toast.success('تم حفظ إعدادات الوضع الليلي');
  };

  const tabs = [
    { id: 'gallery', label: 'معرض الثيمات', icon: FiGrid },
    { id: 'editor', label: 'محرر الألوان', icon: FiSliders },
    { id: 'preview', label: 'المعاينة', icon: FiEye },
    { id: 'darkmode', label: 'الوضع الليلي', icon: FiMoon }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <FiRefreshCw className="animate-spin text-3xl text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiDroplet className="text-blue-600" />
            الثيمات والألوان المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">تخصيص كامل لمظهر النظام</p>
        </div>
        
        <div className="flex gap-2">
          <label className="btn-secondary flex items-center gap-2 cursor-pointer">
            <FiUpload /> استيراد
            <input type="file" accept=".json" onChange={handleImportTheme} className="hidden" />
          </label>
          <button onClick={resetToDefault} className="btn-secondary flex items-center gap-2">
            <FiRefreshCw /> إعادة تعيين
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white shadow-md text-blue-600 font-bold' 
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Gallery Tab */}
      {activeTab === 'gallery' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Toolbar */}
          <div className="flex flex-col md:flex-row gap-4 p-4 bg-white rounded-xl border">
            {/* Search */}
            <div className="flex-1 relative">
              <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="بحث في الثيمات..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            {/* Filters */}
            <div className="flex gap-2">
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">الكل</option>
                <option value="light">فاتح</option>
                <option value="dark">داكن</option>
                <option value="custom">مخصص</option>
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="name">الاسم</option>
                <option value="mode">النوع</option>
              </select>
              
              <div className="flex border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'bg-white'}`}
                >
                  <FiGrid />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'bg-white'}`}
                >
                  <FiList />
                </button>
              </div>
            </div>
          </div>

          {/* Compare Button */}
          <div className="flex justify-end">
            <button
              onClick={() => setShowCompareModal(true)}
              className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <FiLayers /> مقارنة ثيمين
            </button>
          </div>

          {/* Themes Grid/List */}
          <div className={viewMode === 'grid' 
            ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
            : 'space-y-3'
          }>
            {filteredThemes.map(theme => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                isActive={currentTheme?.id === theme.id}
                viewMode={viewMode}
                onSelect={() => changeTheme(theme.id)}
                onExport={() => handleExportTheme(theme)}
                onDelete={theme.isCustom ? () => deleteCustomTheme(theme.id) : null}
                onCompare={() => {
                  if (!compareThemes[0]) setCompareThemes([theme, null]);
                  else if (!compareThemes[1]) setCompareThemes([compareThemes[0], theme]);
                }}
              />
            ))}
          </div>

          {filteredThemes.length === 0 && (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <FiSearch className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">لا توجد ثيمات مطابقة للبحث</p>
            </div>
          )}
        </motion.div>
      )}

      {/* Editor Tab */}
      {activeTab === 'editor' && editingColors && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Editor Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white rounded-xl border">
            <div className="flex items-center gap-4">
              <button
                onClick={undo}
                disabled={historyIndex <= 0}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                title="تراجع"
              >
                <FiRotateCcw />
              </button>
              <button
                onClick={redo}
                disabled={historyIndex >= colorHistory.length - 1}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                title="إعادة"
              >
                <FiRotateCw />
              </button>
              <span className="text-sm text-gray-500">
                {historyIndex + 1} / {colorHistory.length}
              </span>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const colors = generateHarmoniousColors(editingColors.primary);
                  Object.entries(colors).forEach(([key, value]) => {
                    handleColorChange(key, value);
                  });
                  toast.success('تم توليد ألوان متناسقة');
                }}
                className="btn-secondary flex items-center gap-2"
              >
                <FiZap /> توليد ألوان متناسقة
              </button>
              <button
                onClick={() => setShowSaveModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <FiSave /> حفظ كثيم
              </button>
            </div>
          </div>

          {/* Color Groups */}
          <AdvancedColorEditor 
            colors={editingColors} 
            onChange={handleColorChange}
          />
        </motion.div>
      )}

      {/* Preview Tab */}
      {activeTab === 'preview' && editingColors && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Device Selector */}
          <div className="flex justify-center gap-2 p-2 bg-gray-100 rounded-xl">
            {[
              { id: 'desktop', icon: FiMonitor, label: 'كمبيوتر' },
              { id: 'tablet', icon: FiTablet, label: 'تابلت' },
              { id: 'mobile', icon: FiSmartphone, label: 'جوال' },
              { id: 'print', icon: FiPrinter, label: 'طباعة' }
            ].map(device => (
              <button
                key={device.id}
                onClick={() => setPreviewDevice(device.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  previewDevice === device.id
                    ? 'bg-white shadow text-blue-600'
                    : 'text-gray-600 hover:bg-gray-200'
                }`}
              >
                <device.icon />
                {device.label}
              </button>
            ))}
          </div>

          {/* Preview Container */}
          <div className="flex justify-center">
            <div className={`
              transition-all duration-300 rounded-xl overflow-hidden shadow-2xl border-8 border-gray-800
              ${previewDevice === 'desktop' ? 'w-full max-w-4xl' : ''}
              ${previewDevice === 'tablet' ? 'w-[768px]' : ''}
              ${previewDevice === 'mobile' ? 'w-[375px]' : ''}
              ${previewDevice === 'print' ? 'w-full max-w-2xl bg-white' : ''}
            `}>
              <FullPreview colors={editingColors} device={previewDevice} />
            </div>
          </div>
        </motion.div>
      )}

      {/* Dark Mode Tab */}
      {activeTab === 'darkmode' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-white rounded-xl border p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
              <FiMoon className="text-indigo-600" />
              إعدادات الوضع الليلي الذكي
            </h3>

            <div className="space-y-6">
              {/* Enable Toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <h4 className="font-medium text-gray-800">تفعيل الوضع الليلي</h4>
                  <p className="text-sm text-gray-500">تبديل بين الوضع الفاتح والداكن</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={darkModeSettings.enabled}
                    onChange={(e) => setDarkModeSettings(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:right-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Auto Mode */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <h4 className="font-medium text-gray-800 mb-4">وضع التفعيل التلقائي</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { id: 'manual', label: 'يدوي', icon: FiSettings, desc: 'تحكم يدوي' },
                    { id: 'schedule', label: 'جدول زمني', icon: FiClock, desc: 'أوقات محددة' },
                    { id: 'sunset', label: 'غروب/شروق', icon: FiSunrise, desc: 'حسب الشمس' }
                  ].map(mode => (
                    <button
                      key={mode.id}
                      onClick={() => setDarkModeSettings(prev => ({ ...prev, autoMode: mode.id }))}
                      className={`p-4 rounded-xl border-2 transition-all text-right ${
                        darkModeSettings.autoMode === mode.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <mode.icon className={`w-6 h-6 mb-2 ${
                        darkModeSettings.autoMode === mode.id ? 'text-blue-600' : 'text-gray-400'
                      }`} />
                      <h5 className="font-medium">{mode.label}</h5>
                      <p className="text-xs text-gray-500">{mode.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule Settings */}
              {darkModeSettings.autoMode === 'schedule' && (
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h4 className="font-medium text-gray-800 mb-4">الجدول الزمني</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">
                        <FiSunset className="inline ml-1" />
                        بداية الوضع الليلي
                      </label>
                      <input
                        type="time"
                        value={darkModeSettings.startTime}
                        onChange={(e) => setDarkModeSettings(prev => ({ ...prev, startTime: e.target.value }))}
                        className="w-full px-4 py-2 border rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">
                        <FiSunrise className="inline ml-1" />
                        نهاية الوضع الليلي
                      </label>
                      <input
                        type="time"
                        value={darkModeSettings.endTime}
                        onChange={(e) => setDarkModeSettings(prev => ({ ...prev, endTime: e.target.value }))}
                        className="w-full px-4 py-2 border rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Transition Duration */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <h4 className="font-medium text-gray-800 mb-4">مدة الانتقال</h4>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0"
                    max="1000"
                    step="100"
                    value={darkModeSettings.transitionDuration}
                    onChange={(e) => setDarkModeSettings(prev => ({ ...prev, transitionDuration: parseInt(e.target.value) }))}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium w-20">{darkModeSettings.transitionDuration}ms</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">سرعة الانتقال بين الوضعين</p>
              </div>

              <button
                onClick={saveDarkModeSettings}
                className="btn-primary flex items-center gap-2"
              >
                <FiSave /> حفظ الإعدادات
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Save Theme Modal */}
      <AnimatePresence>
        {showSaveModal && (
          <SaveThemeModal
            colors={editingColors}
            onSave={async (name) => {
              await saveCustomTheme({
                id: `custom_${Date.now()}`,
                name,
                mode: currentTheme?.mode || 'light',
                colors: editingColors,
                isCustom: true
              });
              toast.success('تم حفظ الثيم');
              setShowSaveModal(false);
            }}
            onClose={() => setShowSaveModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Compare Modal */}
      <AnimatePresence>
        {showCompareModal && (
          <CompareThemesModal
            themes={allThemes}
            selected={compareThemes}
            onSelect={setCompareThemes}
            onClose={() => {
              setShowCompareModal(false);
              setCompareThemes([null, null]);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};


// Theme Card Component
const ThemeCard = ({ theme, isActive, viewMode, onSelect, onExport, onDelete, onCompare }) => {
  const [showActions, setShowActions] = useState(false);

  if (viewMode === 'list') {
    return (
      <div
        className={`flex items-center justify-between p-4 bg-white rounded-xl border transition-all cursor-pointer ${
          isActive ? 'ring-2 ring-blue-500' : 'hover:shadow-md'
        }`}
        onClick={onSelect}
      >
        <div className="flex items-center gap-4">
          {/* Color Preview */}
          <div className="flex -space-x-2">
            {[theme.colors.primary, theme.colors.secondary, theme.colors.accent].map((color, i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-full border-2 border-white shadow"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          
          <div>
            <h4 className="font-bold text-gray-800">{theme.name}</h4>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              {theme.mode === 'dark' ? <FiMoon className="w-3 h-3" /> : <FiSun className="w-3 h-3" />}
              <span>{theme.mode === 'dark' ? 'داكن' : 'فاتح'}</span>
              {theme.isCustom && <span className="px-2 py-0.5 bg-purple-100 text-purple-600 rounded text-xs">مخصص</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isActive && (
            <span className="px-3 py-1 bg-green-100 text-green-600 rounded-full text-sm flex items-center gap-1">
              <FiCheck /> مفعّل
            </span>
          )}
          <button onClick={(e) => { e.stopPropagation(); onExport(); }} className="p-2 hover:bg-gray-100 rounded-lg">
            <FiDownload className="w-4 h-4" />
          </button>
          {onDelete && (
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-2 hover:bg-red-100 text-red-500 rounded-lg">
              <FiTrash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`relative rounded-xl overflow-hidden cursor-pointer transition-all ${
        isActive ? 'ring-4 ring-blue-500 ring-offset-2' : 'hover:shadow-lg'
      }`}
      onClick={onSelect}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Preview */}
      <div className="h-28 relative" style={{ backgroundColor: theme.colors.bgSecondary }}>
        <div className="absolute right-0 top-0 bottom-0 w-10" style={{ backgroundColor: theme.colors.sidebarBg }}>
          <div className="p-1 space-y-1 mt-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-2 rounded" style={{ backgroundColor: i === 1 ? theme.colors.sidebarActive : theme.colors.sidebarHover }} />
            ))}
          </div>
        </div>
        <div className="absolute left-2 top-2 w-20 h-14 rounded shadow-sm" style={{ backgroundColor: theme.colors.cardBg }}>
          <div className="p-2">
            <div className="h-2 w-12 rounded mb-1" style={{ backgroundColor: theme.colors.primary }} />
            <div className="h-1.5 w-14 rounded" style={{ backgroundColor: theme.colors.textMuted }} />
          </div>
        </div>
        <div className="absolute bottom-2 left-2 flex gap-1">
          <div className="h-4 w-8 rounded" style={{ backgroundColor: theme.colors.primary }} />
          <div className="h-4 w-8 rounded" style={{ backgroundColor: theme.colors.success }} />
        </div>
      </div>

      {/* Info */}
      <div className="p-3 bg-white border-t">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-gray-800 text-sm">{theme.name}</h4>
            <div className="flex items-center gap-1 mt-1">
              {theme.mode === 'dark' ? <FiMoon className="w-3 h-3 text-gray-500" /> : <FiSun className="w-3 h-3 text-yellow-500" />}
              <span className="text-xs text-gray-500">{theme.mode === 'dark' ? 'داكن' : 'فاتح'}</span>
            </div>
          </div>
          {isActive && (
            <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
              <FiCheck className="w-4 h-4 text-white" />
            </div>
          )}
        </div>
        <div className="flex gap-1 mt-2">
          {[theme.colors.primary, theme.colors.secondary, theme.colors.accent, theme.colors.success].map((color, i) => (
            <div key={i} className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: color }} />
          ))}
        </div>
      </div>

      {/* Actions Overlay */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-2 left-2 flex gap-1"
          >
            <button onClick={(e) => { e.stopPropagation(); onExport(); }} className="p-1.5 bg-white rounded-lg shadow hover:bg-gray-100">
              <FiDownload className="w-3 h-3" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onCompare(); }} className="p-1.5 bg-white rounded-lg shadow hover:bg-gray-100">
              <FiLayers className="w-3 h-3" />
            </button>
            {onDelete && (
              <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1.5 bg-white rounded-lg shadow hover:bg-red-100 text-red-500">
                <FiTrash2 className="w-3 h-3" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {theme.isCustom && (
        <div className="absolute top-2 right-2 px-2 py-0.5 bg-purple-500 text-white text-xs rounded">
          مخصص
        </div>
      )}
    </motion.div>
  );
};

// Advanced Color Editor
const AdvancedColorEditor = ({ colors, onChange }) => {
  const [recentColors, setRecentColors] = useState([]);
  const [activeGroup, setActiveGroup] = useState('primary');

  const colorGroups = [
    { id: 'primary', title: 'الألوان الأساسية', icon: '🎨', keys: ['primary', 'secondary', 'accent'] },
    { id: 'status', title: 'ألوان الحالات', icon: '🚦', keys: ['success', 'warning', 'danger', 'info'] },
    { id: 'background', title: 'الخلفيات', icon: '🖼️', keys: ['bgPrimary', 'bgSecondary', 'bgTertiary'] },
    { id: 'text', title: 'النصوص', icon: '📝', keys: ['textPrimary', 'textSecondary', 'textMuted'] },
    { id: 'sidebar', title: 'الشريط الجانبي', icon: '📋', keys: ['sidebarBg', 'sidebarText', 'sidebarHover', 'sidebarActive'] },
    { id: 'card', title: 'البطاقات', icon: '🃏', keys: ['cardBg', 'cardBorder', 'borderLight', 'borderMedium'] }
  ];

  const colorLabels = {
    primary: 'اللون الرئيسي',
    secondary: 'اللون الثانوي',
    accent: 'لون التمييز',
    success: 'النجاح',
    warning: 'التحذير',
    danger: 'الخطر',
    info: 'المعلومات',
    bgPrimary: 'الخلفية الرئيسية',
    bgSecondary: 'الخلفية الثانوية',
    bgTertiary: 'الخلفية الثالثية',
    textPrimary: 'النص الرئيسي',
    textSecondary: 'النص الثانوي',
    textMuted: 'النص الباهت',
    sidebarBg: 'خلفية الشريط',
    sidebarText: 'نص الشريط',
    sidebarHover: 'لون التمرير',
    sidebarActive: 'العنصر النشط',
    cardBg: 'خلفية البطاقة',
    cardBorder: 'حدود البطاقة',
    borderLight: 'حدود خفيفة',
    borderMedium: 'حدود متوسطة'
  };

  const handleColorSelect = (key, value) => {
    onChange(key, value);
    setRecentColors(prev => {
      const filtered = prev.filter(c => c !== value);
      return [value, ...filtered].slice(0, 10);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Groups Sidebar */}
      <div className="lg:col-span-1 space-y-2">
        {colorGroups.map(group => (
          <button
            key={group.id}
            onClick={() => setActiveGroup(group.id)}
            className={`w-full text-right p-3 rounded-xl transition-all flex items-center gap-3 ${
              activeGroup === group.id
                ? 'bg-blue-100 text-blue-700 font-bold'
                : 'bg-white hover:bg-gray-50 text-gray-700'
            }`}
          >
            <span className="text-xl">{group.icon}</span>
            <span>{group.title}</span>
          </button>
        ))}

        {/* Recent Colors */}
        {recentColors.length > 0 && (
          <div className="p-3 bg-white rounded-xl mt-4">
            <h4 className="text-sm font-medium text-gray-600 mb-2">الألوان الأخيرة</h4>
            <div className="flex flex-wrap gap-1">
              {recentColors.map((color, i) => (
                <div
                  key={i}
                  className="w-6 h-6 rounded cursor-pointer border border-gray-200 hover:scale-110 transition-transform"
                  style={{ backgroundColor: color }}
                  onClick={() => navigator.clipboard.writeText(color).then(() => toast.success('تم نسخ اللون'))}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Color Pickers */}
      <div className="lg:col-span-3 bg-white rounded-xl p-6 border">
        <h3 className="text-lg font-bold text-gray-800 mb-6">
          {colorGroups.find(g => g.id === activeGroup)?.icon} {colorGroups.find(g => g.id === activeGroup)?.title}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {colorGroups.find(g => g.id === activeGroup)?.keys.map(key => (
            <div key={key} className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{colorLabels[key]}</label>
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl cursor-pointer border-2 border-gray-200 hover:border-blue-500 transition-all shadow-sm"
                  style={{ backgroundColor: colors[key] }}
                />
                <input
                  type="text"
                  value={colors[key] || ''}
                  onChange={(e) => handleColorSelect(key, e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  dir="ltr"
                />
                <input
                  type="color"
                  value={colors[key] || '#000000'}
                  onChange={(e) => handleColorSelect(key, e.target.value)}
                  className="w-12 h-12 rounded-lg cursor-pointer border-0 p-0"
                />
                <button
                  onClick={() => navigator.clipboard.writeText(colors[key]).then(() => toast.success('تم نسخ اللون'))}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <FiCopy className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


// Full Preview Component
const FullPreview = ({ colors, device }) => {
  const isPrint = device === 'print';

  return (
    <div className={`${isPrint ? 'bg-white p-8' : ''}`} style={{ backgroundColor: isPrint ? '#fff' : colors.bgPrimary }}>
      {!isPrint && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b" style={{ backgroundColor: colors.cardBg, borderColor: colors.borderLight }}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: colors.primary }}></div>
              <span className="font-bold" style={{ color: colors.textPrimary }}>نظام إدارة الأسطول</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full" style={{ backgroundColor: colors.bgSecondary }}></div>
            </div>
          </div>

          <div className="flex" style={{ minHeight: device === 'mobile' ? '400px' : '300px' }}>
            {/* Sidebar */}
            {device !== 'mobile' && (
              <div className="w-48 p-3" style={{ backgroundColor: colors.sidebarBg }}>
                {['الرئيسية', 'السائقين', 'المركبات', 'المدفوعات', 'التقارير'].map((item, i) => (
                  <div
                    key={item}
                    className="px-3 py-2 rounded-lg mb-1 text-sm"
                    style={{
                      backgroundColor: i === 0 ? colors.sidebarActive : 'transparent',
                      color: colors.sidebarText
                    }}
                  >
                    {item}
                  </div>
                ))}
              </div>
            )}

            {/* Content */}
            <div className="flex-1 p-4" style={{ backgroundColor: colors.bgSecondary }}>
              {/* Stats Cards */}
              <div className={`grid ${device === 'mobile' ? 'grid-cols-2' : 'grid-cols-4'} gap-3 mb-4`}>
                {[
                  { label: 'السائقين', value: '24', color: colors.primary },
                  { label: 'المركبات', value: '18', color: colors.success },
                  { label: 'الإيرادات', value: '45K', color: colors.accent },
                  { label: 'المصروفات', value: '12K', color: colors.warning }
                ].map((stat, i) => (
                  <div key={i} className="p-3 rounded-xl" style={{ backgroundColor: colors.cardBg }}>
                    <div className="text-xs mb-1" style={{ color: colors.textMuted }}>{stat.label}</div>
                    <div className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
                  </div>
                ))}
              </div>

              {/* Table Preview */}
              <div className="rounded-xl overflow-hidden" style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.cardBorder}` }}>
                <div className="p-3 border-b" style={{ borderColor: colors.borderLight }}>
                  <span className="font-bold" style={{ color: colors.textPrimary }}>آخر العمليات</span>
                </div>
                <div className="divide-y" style={{ borderColor: colors.borderLight }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium" style={{ color: colors.textPrimary }}>عملية #{i}</div>
                        <div className="text-xs" style={{ color: colors.textMuted }}>منذ {i} ساعة</div>
                      </div>
                      <span className="px-2 py-1 rounded text-xs text-white" style={{ backgroundColor: i === 1 ? colors.success : i === 2 ? colors.warning : colors.info }}>
                        {i === 1 ? 'مكتمل' : i === 2 ? 'قيد التنفيذ' : 'جديد'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {isPrint && (
        <div className="space-y-6">
          <div className="text-center border-b pb-4">
            <h1 className="text-2xl font-bold" style={{ color: colors.primary }}>تقرير النظام</h1>
            <p className="text-gray-500">معاينة الطباعة</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 border rounded">
              <h3 className="font-bold mb-2" style={{ color: colors.textPrimary }}>الإحصائيات</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>السائقين:</span><span>24</span></div>
                <div className="flex justify-between"><span>المركبات:</span><span>18</span></div>
              </div>
            </div>
            <div className="p-4 border rounded">
              <h3 className="font-bold mb-2" style={{ color: colors.textPrimary }}>المالية</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>الإيرادات:</span><span style={{ color: colors.success }}>45,000</span></div>
                <div className="flex justify-between"><span>المصروفات:</span><span style={{ color: colors.danger }}>12,000</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Save Theme Modal
const SaveThemeModal = ({ colors, onSave, onClose }) => {
  const [name, setName] = useState('');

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
        className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold text-gray-800 mb-4">حفظ الثيم</h3>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">اسم الثيم</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="مثال: ثيمي المفضل"
            autoFocus
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">معاينة الألوان</label>
          <div className="flex gap-2">
            {[colors.primary, colors.secondary, colors.accent, colors.success, colors.sidebarBg].map((color, i) => (
              <div key={i} className="w-8 h-8 rounded-lg border" style={{ backgroundColor: color }} />
            ))}
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
            إلغاء
          </button>
          <button
            onClick={() => name && onSave(name)}
            disabled={!name}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 flex items-center gap-2"
          >
            <FiSave /> حفظ
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Compare Themes Modal
const CompareThemesModal = ({ themes, selected, onSelect, onClose }) => {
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
        className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-xl font-bold">مقارنة الثيمات</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <FiX />
          </button>
        </div>

        <div className="p-4">
          {/* Theme Selectors */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            {[0, 1].map(index => (
              <div key={index}>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الثيم {index + 1}
                </label>
                <select
                  value={selected[index]?.id || ''}
                  onChange={(e) => {
                    const theme = themes.find(t => t.id === e.target.value);
                    const newSelected = [...selected];
                    newSelected[index] = theme;
                    onSelect(newSelected);
                  }}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">اختر ثيم...</option>
                  {themes.map(theme => (
                    <option key={theme.id} value={theme.id}>{theme.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Comparison */}
          {selected[0] && selected[1] && (
            <div className="grid grid-cols-2 gap-4">
              {selected.map((theme, i) => (
                <div key={i} className="rounded-xl overflow-hidden border">
                  <div className="p-3 bg-gray-100 font-bold text-center">{theme.name}</div>
                  <FullPreview colors={theme.colors} device="desktop" />
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AdvancedThemeSettings;
