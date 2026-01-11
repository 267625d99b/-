import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiDroplet, FiSun, FiMoon, FiCheck, FiPlus, FiTrash2, 
  FiSave, FiRefreshCw, FiEye, FiEdit2, FiCopy, FiX
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useTheme, presetThemes } from '../../contexts/ThemeContext';

const ThemeSettings = () => {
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

  const [activeTab, setActiveTab] = useState('presets'); // presets, customize, saved
  const [editingColors, setEditingColors] = useState(null);
  const [newThemeName, setNewThemeName] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [previewTheme, setPreviewTheme] = useState(null);

  // تهيئة الألوان للتعديل
  useEffect(() => {
    if (currentTheme) {
      setEditingColors({ ...currentTheme.colors });
    }
  }, [currentTheme]);

  // تطبيق لون فوري
  const handleColorChange = (colorKey, value) => {
    const updated = { ...editingColors, [colorKey]: value };
    setEditingColors(updated);
    updateThemeColors({ [colorKey]: value });
  };

  // حفظ كثيم مخصص
  const handleSaveAsCustom = async () => {
    if (!newThemeName.trim()) {
      toast.error('الرجاء إدخال اسم للثيم');
      return;
    }

    const newTheme = {
      name: newThemeName,
      nameEn: newThemeName,
      mode: currentTheme.mode,
      colors: editingColors
    };

    await saveCustomTheme(newTheme);
    toast.success('تم حفظ الثيم المخصص بنجاح! ✨');
    setShowSaveModal(false);
    setNewThemeName('');
  };

  // حذف ثيم مخصص
  const handleDeleteCustomTheme = async (themeId) => {
    if (window.confirm('هل تريد حذف هذا الثيم؟')) {
      await deleteCustomTheme(themeId);
      toast.success('تم حذف الثيم');
    }
  };

  // مجموعات الألوان للتعديل
  const colorGroups = [
    {
      title: 'الألوان الأساسية',
      icon: '🎨',
      colors: [
        { key: 'primary', label: 'اللون الرئيسي', desc: 'الأزرار والروابط' },
        { key: 'secondary', label: 'اللون الثانوي', desc: 'العناصر الثانوية' },
        { key: 'accent', label: 'لون التمييز', desc: 'التأكيدات والإبرازات' },
      ]
    },
    {
      title: 'ألوان الحالات',
      icon: '🚦',
      colors: [
        { key: 'success', label: 'النجاح', desc: 'العمليات الناجحة' },
        { key: 'warning', label: 'التحذير', desc: 'التنبيهات' },
        { key: 'danger', label: 'الخطر', desc: 'الأخطاء والحذف' },
        { key: 'info', label: 'المعلومات', desc: 'الإشعارات' },
      ]
    },
    {
      title: 'ألوان الخلفية',
      icon: '🖼️',
      colors: [
        { key: 'bgPrimary', label: 'الخلفية الرئيسية', desc: 'خلفية الصفحة' },
        { key: 'bgSecondary', label: 'الخلفية الثانوية', desc: 'خلفية الأقسام' },
        { key: 'bgTertiary', label: 'الخلفية الثالثية', desc: 'خلفية العناصر' },
      ]
    },
    {
      title: 'ألوان النصوص',
      icon: '📝',
      colors: [
        { key: 'textPrimary', label: 'النص الرئيسي', desc: 'العناوين والنصوص المهمة' },
        { key: 'textSecondary', label: 'النص الثانوي', desc: 'النصوص العادية' },
        { key: 'textMuted', label: 'النص الباهت', desc: 'النصوص الأقل أهمية' },
      ]
    },
    {
      title: 'الشريط الجانبي',
      icon: '📋',
      colors: [
        { key: 'sidebarBg', label: 'خلفية الشريط', desc: 'لون خلفية القائمة' },
        { key: 'sidebarText', label: 'نص الشريط', desc: 'لون النصوص' },
        { key: 'sidebarHover', label: 'لون التمرير', desc: 'عند المرور بالماوس' },
        { key: 'sidebarActive', label: 'العنصر النشط', desc: 'الصفحة الحالية' },
      ]
    },
    {
      title: 'البطاقات والحدود',
      icon: '🃏',
      colors: [
        { key: 'cardBg', label: 'خلفية البطاقة', desc: 'لون البطاقات' },
        { key: 'cardBorder', label: 'حدود البطاقة', desc: 'لون الإطار' },
        { key: 'borderLight', label: 'حدود خفيفة', desc: 'الفواصل' },
        { key: 'borderMedium', label: 'حدود متوسطة', desc: 'الحدود الواضحة' },
      ]
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <FiRefreshCw className="animate-spin text-3xl text-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* التبويبات */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
        {[
          { id: 'presets', label: 'ثيمات جاهزة', icon: FiDroplet },
          { id: 'customize', label: 'تخصيص الألوان', icon: FiEdit2 },
          { id: 'saved', label: 'ثيماتي المحفوظة', icon: FiSave },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all ${
              activeTab === tab.id 
                ? 'bg-white shadow-md text-primary-600 font-bold' 
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* الثيمات الجاهزة */}
      {activeTab === 'presets' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-800">اختر ثيم جاهز</h3>
            <button
              onClick={resetToDefault}
              className="text-sm text-gray-500 hover:text-primary-600 flex items-center gap-1"
            >
              <FiRefreshCw className="w-4 h-4" />
              إعادة للافتراضي
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.values(presetThemes).map(theme => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                isActive={currentTheme.id === theme.id}
                onSelect={() => changeTheme(theme.id)}
                onPreview={() => setPreviewTheme(theme)}
              />
            ))}
          </div>
        </motion.div>
      )}

      {/* تخصيص الألوان */}
      {activeTab === 'customize' && editingColors && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* شريط الأدوات */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <span className="text-gray-600">الوضع الحالي:</span>
              <button
                onClick={() => {
                  const newMode = currentTheme.mode === 'light' ? 'dark' : 'light';
                  const baseTheme = newMode === 'dark' ? presetThemes.dark : presetThemes.default;
                  updateThemeColors(baseTheme.colors);
                  setEditingColors(baseTheme.colors);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  currentTheme.mode === 'dark' 
                    ? 'bg-gray-800 text-white' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {currentTheme.mode === 'dark' ? <FiMoon /> : <FiSun />}
                {currentTheme.mode === 'dark' ? 'داكن' : 'فاتح'}
              </button>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setShowSaveModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <FiSave /> حفظ كثيم مخصص
              </button>
            </div>
          </div>

          {/* مجموعات الألوان */}
          {colorGroups.map((group, idx) => (
            <motion.div
              key={group.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white rounded-xl p-6 shadow-sm border"
            >
              <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>{group.icon}</span>
                {group.title}
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {group.colors.map(color => (
                  <ColorPicker
                    key={color.key}
                    label={color.label}
                    description={color.desc}
                    value={editingColors[color.key]}
                    onChange={(value) => handleColorChange(color.key, value)}
                  />
                ))}
              </div>
            </motion.div>
          ))}

          {/* معاينة حية */}
          <LivePreview colors={editingColors} mode={currentTheme.mode} />
        </motion.div>
      )}

      {/* الثيمات المحفوظة */}
      {activeTab === 'saved' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {customThemes.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <FiDroplet className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-600 mb-2">لا توجد ثيمات محفوظة</h3>
              <p className="text-gray-500 mb-4">قم بتخصيص الألوان وحفظها كثيم مخصص</p>
              <button
                onClick={() => setActiveTab('customize')}
                className="btn-primary"
              >
                <FiPlus className="inline ml-2" />
                إنشاء ثيم جديد
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {customThemes.map(theme => (
                <ThemeCard
                  key={theme.id}
                  theme={theme}
                  isActive={currentTheme.id === theme.id}
                  onSelect={() => changeTheme(theme.id)}
                  onDelete={() => handleDeleteCustomTheme(theme.id)}
                  isCustom
                />
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* نافذة حفظ الثيم */}
      <AnimatePresence>
        {showSaveModal && (
          <SaveThemeModal
            onSave={handleSaveAsCustom}
            onClose={() => setShowSaveModal(false)}
            themeName={newThemeName}
            setThemeName={setNewThemeName}
            colors={editingColors}
          />
        )}
      </AnimatePresence>

      {/* نافذة المعاينة */}
      <AnimatePresence>
        {previewTheme && (
          <ThemePreviewModal
            theme={previewTheme}
            onClose={() => setPreviewTheme(null)}
            onApply={() => {
              changeTheme(previewTheme.id);
              setPreviewTheme(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// مكون بطاقة الثيم
const ThemeCard = ({ theme, isActive, onSelect, onPreview, onDelete, isCustom }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative rounded-xl overflow-hidden cursor-pointer transition-all ${
        isActive ? 'ring-4 ring-primary-500 ring-offset-2' : 'hover:shadow-lg'
      }`}
      onClick={onSelect}
    >
      {/* معاينة الألوان */}
      <div className="h-24 relative" style={{ backgroundColor: theme.colors.bgSecondary }}>
        {/* شريط جانبي مصغر */}
        <div 
          className="absolute right-0 top-0 bottom-0 w-8"
          style={{ backgroundColor: theme.colors.sidebarBg }}
        >
          <div className="p-1 space-y-1 mt-2">
            {[1, 2, 3].map(i => (
              <div 
                key={i}
                className="h-2 rounded"
                style={{ backgroundColor: i === 1 ? theme.colors.sidebarActive : theme.colors.sidebarHover }}
              />
            ))}
          </div>
        </div>
        
        {/* بطاقة مصغرة */}
        <div 
          className="absolute left-2 top-2 w-16 h-12 rounded shadow-sm"
          style={{ backgroundColor: theme.colors.cardBg }}
        >
          <div className="p-1">
            <div className="h-1.5 w-8 rounded mb-1" style={{ backgroundColor: theme.colors.primary }} />
            <div className="h-1 w-10 rounded" style={{ backgroundColor: theme.colors.textMuted }} />
          </div>
        </div>

        {/* أزرار مصغرة */}
        <div className="absolute bottom-2 left-2 flex gap-1">
          <div className="h-3 w-6 rounded" style={{ backgroundColor: theme.colors.primary }} />
          <div className="h-3 w-6 rounded" style={{ backgroundColor: theme.colors.secondary }} />
        </div>
      </div>

      {/* معلومات الثيم */}
      <div className="p-3 bg-white border-t">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-gray-800 text-sm">{theme.name}</h4>
            <div className="flex items-center gap-1 mt-1">
              {theme.mode === 'dark' ? (
                <FiMoon className="w-3 h-3 text-gray-500" />
              ) : (
                <FiSun className="w-3 h-3 text-yellow-500" />
              )}
              <span className="text-xs text-gray-500">
                {theme.mode === 'dark' ? 'داكن' : 'فاتح'}
              </span>
            </div>
          </div>
          
          {isActive && (
            <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
              <FiCheck className="w-4 h-4 text-white" />
            </div>
          )}
        </div>

        {/* ألوان الثيم */}
        <div className="flex gap-1 mt-2">
          {[theme.colors.primary, theme.colors.secondary, theme.colors.accent, theme.colors.success].map((color, i) => (
            <div 
              key={i}
              className="w-4 h-4 rounded-full border border-gray-200"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* أزرار الإجراءات */}
      {(onPreview || isCustom) && (
        <div className="absolute top-2 left-2 flex gap-1">
          {onPreview && (
            <button
              onClick={(e) => { e.stopPropagation(); onPreview(); }}
              className="p-1.5 bg-white rounded-lg shadow hover:bg-gray-100"
            >
              <FiEye className="w-3 h-3" />
            </button>
          )}
          {isCustom && onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="p-1.5 bg-white rounded-lg shadow hover:bg-red-100 text-red-500"
            >
              <FiTrash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
};

// مكون اختيار اللون
const ColorPicker = ({ label, description, value, onChange }) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <p className="text-xs text-gray-500">{description}</p>
      
      <div className="flex items-center gap-2">
        <div 
          className="w-10 h-10 rounded-lg cursor-pointer border-2 border-gray-200 hover:border-primary-500 transition-all shadow-sm"
          style={{ backgroundColor: value }}
          onClick={() => setShowPicker(!showPicker)}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          dir="ltr"
        />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
        />
      </div>
    </div>
  );
};

// مكون المعاينة الحية
const LivePreview = ({ colors, mode }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="rounded-xl overflow-hidden shadow-lg border"
    >
      <div className="p-4 border-b" style={{ backgroundColor: colors.headerBg }}>
        <h4 className="font-bold" style={{ color: colors.textPrimary }}>معاينة حية</h4>
      </div>
      
      <div className="flex" style={{ backgroundColor: colors.bgSecondary, minHeight: '200px' }}>
        {/* شريط جانبي */}
        <div className="w-48 p-3" style={{ backgroundColor: colors.sidebarBg }}>
          {['الرئيسية', 'السائقين', 'المركبات', 'المدفوعات'].map((item, i) => (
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

        {/* المحتوى */}
        <div className="flex-1 p-4">
          {/* بطاقة */}
          <div 
            className="rounded-xl p-4 mb-4 shadow-sm"
            style={{ 
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
              borderWidth: '1px'
            }}
          >
            <h5 className="font-bold mb-2" style={{ color: colors.textPrimary }}>
              بطاقة نموذجية
            </h5>
            <p className="text-sm mb-3" style={{ color: colors.textSecondary }}>
              هذا نص توضيحي لمعاينة الألوان
            </p>
            <div className="flex gap-2">
              <button 
                className="px-4 py-2 rounded-lg text-white text-sm"
                style={{ backgroundColor: colors.primary }}
              >
                زر رئيسي
              </button>
              <button 
                className="px-4 py-2 rounded-lg text-white text-sm"
                style={{ backgroundColor: colors.secondary }}
              >
                زر ثانوي
              </button>
            </div>
          </div>

          {/* حالات */}
          <div className="flex gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-white text-xs" style={{ backgroundColor: colors.success }}>نجاح</span>
            <span className="px-3 py-1 rounded-full text-white text-xs" style={{ backgroundColor: colors.warning }}>تحذير</span>
            <span className="px-3 py-1 rounded-full text-white text-xs" style={{ backgroundColor: colors.danger }}>خطر</span>
            <span className="px-3 py-1 rounded-full text-white text-xs" style={{ backgroundColor: colors.info }}>معلومات</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// نافذة حفظ الثيم
const SaveThemeModal = ({ onSave, onClose, themeName, setThemeName, colors }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">حفظ الثيم المخصص</h3>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم الثيم</label>
            <input
              type="text"
              value={themeName}
              onChange={(e) => setThemeName(e.target.value)}
              className="input-field"
              placeholder="مثال: ثيمي المفضل"
              autoFocus
            />
          </div>

          {/* معاينة الألوان */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">معاينة الألوان</label>
            <div className="flex gap-2">
              {[colors.primary, colors.secondary, colors.accent, colors.success, colors.sidebarBg].map((color, i) => (
                <div 
                  key={i}
                  className="w-8 h-8 rounded-lg border"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <button onClick={onClose} className="btn-secondary">إلغاء</button>
            <button onClick={onSave} className="btn-primary flex items-center gap-2">
              <FiSave /> حفظ الثيم
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

// نافذة معاينة الثيم
const ThemePreviewModal = ({ theme, onClose, onApply }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-xl font-bold">معاينة: {theme.name}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <FiX />
          </button>
        </div>

        <div className="p-4 overflow-y-auto max-h-[60vh]">
          <LivePreview colors={theme.colors} mode={theme.mode} />
        </div>

        <div className="p-4 border-t flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">إغلاق</button>
          <button onClick={onApply} className="btn-primary flex items-center gap-2">
            <FiCheck /> تطبيق هذا الثيم
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ThemeSettings;
