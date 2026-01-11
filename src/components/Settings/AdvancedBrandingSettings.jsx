import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiUpload, FiImage, FiDroplet, FiType, FiSave, FiRefreshCw,
  FiEye, FiX, FiSun, FiMoon, FiEdit3, FiCircle, FiSquare,
  FiHexagon, FiGrid, FiMove, FiRotateCw, FiZoomIn, FiZoomOut,
  FiDownload, FiCopy, FiTrash2, FiPlus, FiCheck, FiSettings,
  FiPrinter, FiFileText, FiLock, FiUnlock, FiLayers
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { useBranding } from '../../contexts/BrandingContext';

const AdvancedBrandingSettings = () => {
  const { branding, updateBranding, loading } = useBranding();
  const [activeTab, setActiveTab] = useState('logo');
  const [localBranding, setLocalBranding] = useState(branding);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocalBranding(branding);
  }, [branding]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateBranding(localBranding);
      toast.success('تم حفظ إعدادات الهوية البصرية');
    } catch {
      toast.error('خطأ في الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'logo', label: 'الشعار', icon: FiImage },
    { id: 'stamp', label: 'الختم', icon: FiCircle },
    { id: 'watermark', label: 'العلامة المائية', icon: FiLayers },
    { id: 'signature', label: 'التوقيع', icon: FiEdit3 },
    { id: 'preview', label: 'المعاينة', icon: FiEye }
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
            <FiDroplet className="text-purple-600" />
            الهوية البصرية المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">إدارة شاملة للشعار والختم والعلامة المائية</p>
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

      {/* Logo Tab */}
      {activeTab === 'logo' && (
        <LogoManager 
          branding={localBranding} 
          onChange={setLocalBranding} 
        />
      )}

      {/* Stamp Tab */}
      {activeTab === 'stamp' && (
        <StampManager 
          branding={localBranding} 
          onChange={setLocalBranding} 
        />
      )}

      {/* Watermark Tab */}
      {activeTab === 'watermark' && (
        <WatermarkManager 
          branding={localBranding} 
          onChange={setLocalBranding} 
        />
      )}

      {/* Signature Tab */}
      {activeTab === 'signature' && (
        <SignatureManager 
          branding={localBranding} 
          onChange={setLocalBranding} 
        />
      )}

      {/* Preview Tab */}
      {activeTab === 'preview' && (
        <FullPreview branding={localBranding} />
      )}
    </div>
  );
};

// Logo Manager Component
const LogoManager = ({ branding, onChange }) => {
  const [logoMode, setLogoMode] = useState('light');
  const logoLightRef = useRef(null);
  const logoDarkRef = useRef(null);
  const logoIconRef = useRef(null);

  const handleUpload = (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة كبير جداً! الحد الأقصى 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      onChange(prev => ({ ...prev, [field]: reader.result }));
      toast.success('تم رفع الشعار');
    };
    reader.readAsDataURL(file);
  };

  const generateTextLogo = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 400;
    canvas.height = 100;
    
    ctx.fillStyle = branding.primary_color || '#2563eb';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(branding.company_name || 'اسم الشركة', 200, 50);
    
    const dataUrl = canvas.toDataURL('image/png');
    onChange(prev => ({ ...prev, logo: dataUrl }));
    toast.success('تم توليد شعار نصي');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Logo Variants */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiImage className="text-purple-600" />
          نسخ الشعار المختلفة
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Light Mode Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiSun className="text-yellow-500" />
              شعار الوضع الفاتح
            </label>
            <div 
              className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-500 transition-colors cursor-pointer bg-white min-h-[150px] flex items-center justify-center"
              onClick={() => logoLightRef.current?.click()}
            >
              {branding.logo ? (
                <div className="relative">
                  <img src={branding.logo} alt="Logo Light" className="max-h-24 mx-auto" />
                  <button
                    onClick={(e) => { e.stopPropagation(); onChange(prev => ({ ...prev, logo: '' })); }}
                    className="absolute -top-2 -left-2 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div>
                  <FiUpload className="mx-auto text-3xl text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">رفع شعار</p>
                </div>
              )}
            </div>
            <input ref={logoLightRef} type="file" accept="image/*" onChange={(e) => handleUpload(e, 'logo')} className="hidden" />
          </div>

          {/* Dark Mode Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiMoon className="text-indigo-500" />
              شعار الوضع الداكن
            </label>
            <div 
              className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-500 transition-colors cursor-pointer bg-gray-800 min-h-[150px] flex items-center justify-center"
              onClick={() => logoDarkRef.current?.click()}
            >
              {branding.logo_dark ? (
                <div className="relative">
                  <img src={branding.logo_dark} alt="Logo Dark" className="max-h-24 mx-auto" />
                  <button
                    onClick={(e) => { e.stopPropagation(); onChange(prev => ({ ...prev, logo_dark: '' })); }}
                    className="absolute -top-2 -left-2 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div>
                  <FiUpload className="mx-auto text-3xl text-gray-500 mb-2" />
                  <p className="text-sm text-gray-400">رفع شعار</p>
                </div>
              )}
            </div>
            <input ref={logoDarkRef} type="file" accept="image/*" onChange={(e) => handleUpload(e, 'logo_dark')} className="hidden" />
          </div>

          {/* Icon Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiGrid className="text-green-500" />
              شعار مصغر (أيقونة)
            </label>
            <div 
              className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-500 transition-colors cursor-pointer bg-gray-50 min-h-[150px] flex items-center justify-center"
              onClick={() => logoIconRef.current?.click()}
            >
              {branding.logo_icon ? (
                <div className="relative">
                  <img src={branding.logo_icon} alt="Logo Icon" className="max-h-16 mx-auto" />
                  <button
                    onClick={(e) => { e.stopPropagation(); onChange(prev => ({ ...prev, logo_icon: '' })); }}
                    className="absolute -top-2 -left-2 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div>
                  <FiUpload className="mx-auto text-3xl text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">رفع أيقونة</p>
                  <p className="text-xs text-gray-400">64x64 مفضل</p>
                </div>
              )}
            </div>
            <input ref={logoIconRef} type="file" accept="image/*" onChange={(e) => handleUpload(e, 'logo_icon')} className="hidden" />
          </div>
        </div>

        {/* Generate Text Logo */}
        <div className="mt-6 p-4 bg-gray-50 rounded-xl">
          <h4 className="font-medium text-gray-800 mb-3">توليد شعار نصي</h4>
          <div className="flex gap-3">
            <input
              type="text"
              value={branding.company_name || ''}
              onChange={(e) => onChange(prev => ({ ...prev, company_name: e.target.value }))}
              className="flex-1 px-4 py-2 border rounded-lg"
              placeholder="اسم الشركة"
            />
            <button
              onClick={generateTextLogo}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
            >
              <FiType /> توليد
            </button>
          </div>
        </div>
      </div>

      {/* Logo Preview in Different Places */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">معاينة الشعار</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Header Preview */}
          <div className="p-4 bg-gray-100 rounded-xl">
            <p className="text-xs text-gray-500 mb-2">في الترويسة</p>
            <div className="bg-white p-3 rounded-lg shadow flex items-center gap-3">
              {branding.logo ? (
                <img src={branding.logo} alt="" className="h-8" />
              ) : (
                <div className="w-8 h-8 bg-purple-100 rounded flex items-center justify-center">
                  <FiImage className="text-purple-600" />
                </div>
              )}
              <span className="font-bold text-gray-800">{branding.company_name || 'اسم الشركة'}</span>
            </div>
          </div>

          {/* Sidebar Preview */}
          <div className="p-4 bg-gray-800 rounded-xl">
            <p className="text-xs text-gray-400 mb-2">في الشريط الجانبي</p>
            <div className="flex items-center gap-3 p-2">
              {branding.logo_dark || branding.logo ? (
                <img src={branding.logo_dark || branding.logo} alt="" className="h-10" />
              ) : (
                <div className="w-10 h-10 bg-gray-700 rounded flex items-center justify-center">
                  <FiImage className="text-gray-400" />
                </div>
              )}
            </div>
          </div>

          {/* Favicon Preview */}
          <div className="p-4 bg-gray-100 rounded-xl">
            <p className="text-xs text-gray-500 mb-2">كأيقونة</p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white rounded shadow flex items-center justify-center overflow-hidden">
                {branding.logo_icon || branding.logo ? (
                  <img src={branding.logo_icon || branding.logo} alt="" className="w-6 h-6 object-contain" />
                ) : (
                  <FiImage className="text-gray-400" />
                )}
              </div>
              <span className="text-sm text-gray-600">Tab Icon</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};


// Stamp Manager Component
const StampManager = ({ branding, onChange }) => {
  const [stampType, setStampType] = useState('circle');
  const [stampText, setStampText] = useState(branding.company_name || '');
  const [stampSubText, setStampSubText] = useState('');
  const [stampColor, setStampColor] = useState(branding.primary_color || '#1e3a5f');
  const canvasRef = useRef(null);

  const stampTemplates = [
    { id: 'circle', name: 'دائري', icon: FiCircle },
    { id: 'square', name: 'مربع', icon: FiSquare },
    { id: 'hexagon', name: 'سداسي', icon: FiHexagon }
  ];

  const generateStamp = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const size = 200;
    canvas.width = size;
    canvas.height = size;
    
    ctx.clearRect(0, 0, size, size);
    
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 10;
    
    // Draw outer border
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 4;
    
    if (stampType === 'circle') {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner circle
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius - 15, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stampType === 'square') {
      ctx.strokeRect(10, 10, size - 20, size - 20);
      ctx.strokeRect(25, 25, size - 50, size - 50);
    } else {
      // Hexagon
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    
    // Draw circular text
    if (stampText && stampType === 'circle') {
      ctx.fillStyle = stampColor;
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const text = stampText;
      const textRadius = radius - 25;
      const startAngle = -Math.PI / 2;
      const anglePerChar = (Math.PI * 1.5) / text.length;
      
      for (let i = 0; i < text.length; i++) {
        const angle = startAngle + anglePerChar * i;
        const x = centerX + textRadius * Math.cos(angle);
        const y = centerY + textRadius * Math.sin(angle);
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
    } else if (stampText) {
      ctx.fillStyle = stampColor;
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, centerX, centerY - 20);
    }
    
    // Center text or logo
    if (stampSubText) {
      ctx.fillStyle = stampColor;
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampSubText, centerX, centerY + 10);
    }
    
    // Date
    const date = new Date().toLocaleDateString('ar-SA');
    ctx.font = '12px Arial';
    ctx.fillText(date, centerX, centerY + 40);
    
  }, [stampType, stampText, stampSubText, stampColor]);

  useEffect(() => {
    generateStamp();
  }, [generateStamp]);

  const saveStamp = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const dataUrl = canvas.toDataURL('image/png');
    onChange(prev => ({ ...prev, stamp: dataUrl }));
    toast.success('تم حفظ الختم');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stamp Builder */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiCircle className="text-purple-600" />
            منشئ الختم
          </h3>

          {/* Template Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">شكل الختم</label>
            <div className="flex gap-2">
              {stampTemplates.map(template => (
                <button
                  key={template.id}
                  onClick={() => setStampType(template.id)}
                  className={`flex-1 p-3 rounded-lg border-2 flex flex-col items-center gap-2 transition-all ${
                    stampType === template.id
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <template.icon className={`w-6 h-6 ${stampType === template.id ? 'text-purple-600' : 'text-gray-400'}`} />
                  <span className="text-sm">{template.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Stamp Text */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">النص الدائري</label>
              <input
                type="text"
                value={stampText}
                onChange={(e) => setStampText(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="اسم الشركة أو المؤسسة"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">النص المركزي</label>
              <input
                type="text"
                value={stampSubText}
                onChange={(e) => setStampSubText(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
                placeholder="مثال: معتمد"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">لون الختم</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={stampColor}
                  onChange={(e) => setStampColor(e.target.value)}
                  className="w-12 h-12 rounded-lg cursor-pointer border-0"
                />
                <div className="flex gap-1">
                  {['#1e3a5f', '#dc2626', '#059669', '#7c3aed', '#000000'].map(color => (
                    <button
                      key={color}
                      onClick={() => setStampColor(color)}
                      className={`w-8 h-8 rounded-lg border-2 ${stampColor === color ? 'border-gray-800' : 'border-gray-200'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={saveStamp}
            className="w-full mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
          >
            <FiSave /> حفظ الختم
          </button>
        </div>

        {/* Stamp Preview */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">معاينة الختم</h3>
          
          <div className="flex justify-center items-center min-h-[250px] bg-gray-50 rounded-xl">
            <canvas ref={canvasRef} className="max-w-full" />
          </div>

          {/* Current Stamp */}
          {branding.stamp && (
            <div className="mt-4 p-4 bg-gray-100 rounded-xl">
              <p className="text-sm text-gray-600 mb-2">الختم الحالي:</p>
              <img src={branding.stamp} alt="Current Stamp" className="max-h-24 mx-auto" />
            </div>
          )}
        </div>
      </div>

      {/* Stamp Settings */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">إعدادات الختم</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer">
            <div>
              <span className="font-medium text-gray-800">إظهار الختم في الإيصالات</span>
              <p className="text-sm text-gray-500">يظهر الختم تلقائياً في جميع الإيصالات</p>
            </div>
            <input
              type="checkbox"
              checked={branding.show_stamp}
              onChange={(e) => onChange(prev => ({ ...prev, show_stamp: e.target.checked }))}
              className="w-5 h-5 text-purple-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer">
            <div>
              <span className="font-medium text-gray-800">إظهار الختم في التقارير</span>
              <p className="text-sm text-gray-500">يظهر الختم في التقارير المطبوعة</p>
            </div>
            <input
              type="checkbox"
              checked={branding.show_stamp_reports}
              onChange={(e) => onChange(prev => ({ ...prev, show_stamp_reports: e.target.checked }))}
              className="w-5 h-5 text-purple-600 rounded"
            />
          </label>
        </div>
      </div>
    </motion.div>
  );
};


// Watermark Manager Component
const WatermarkManager = ({ branding, onChange }) => {
  const [watermarkType, setWatermarkType] = useState('text');
  const [watermarkText, setWatermarkText] = useState(branding.watermark_text || 'سري');
  const [watermarkAngle, setWatermarkAngle] = useState(branding.watermark_angle || -45);
  const [watermarkPosition, setWatermarkPosition] = useState(branding.watermark_position || 'center');
  const [watermarkRepeat, setWatermarkRepeat] = useState(branding.watermark_repeat || false);
  const [dynamicType, setDynamicType] = useState('none');
  const watermarkRef = useRef(null);

  const positions = [
    { id: 'top-right', label: 'أعلى يمين' },
    { id: 'top-center', label: 'أعلى وسط' },
    { id: 'top-left', label: 'أعلى يسار' },
    { id: 'center-right', label: 'وسط يمين' },
    { id: 'center', label: 'المنتصف' },
    { id: 'center-left', label: 'وسط يسار' },
    { id: 'bottom-right', label: 'أسفل يمين' },
    { id: 'bottom-center', label: 'أسفل وسط' },
    { id: 'bottom-left', label: 'أسفل يسار' }
  ];

  const dynamicOptions = [
    { id: 'none', label: 'بدون' },
    { id: 'username', label: 'اسم المستخدم' },
    { id: 'date', label: 'التاريخ والوقت' },
    { id: 'docnum', label: 'رقم المستند' },
    { id: 'confidential', label: 'سري' },
    { id: 'copy', label: 'نسخة' }
  ];

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      onChange(prev => ({ ...prev, watermark: reader.result }));
      setWatermarkType('image');
      toast.success('تم رفع العلامة المائية');
    };
    reader.readAsDataURL(file);
  };

  const saveWatermarkSettings = () => {
    onChange(prev => ({
      ...prev,
      watermark_text: watermarkText,
      watermark_angle: watermarkAngle,
      watermark_position: watermarkPosition,
      watermark_repeat: watermarkRepeat,
      watermark_dynamic: dynamicType
    }));
    toast.success('تم حفظ إعدادات العلامة المائية');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Watermark Settings */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiLayers className="text-purple-600" />
            إعدادات العلامة المائية
          </h3>

          {/* Type Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">نوع العلامة</label>
            <div className="flex gap-2">
              <button
                onClick={() => setWatermarkType('text')}
                className={`flex-1 p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
                  watermarkType === 'text' ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
              >
                <FiType /> نصية
              </button>
              <button
                onClick={() => setWatermarkType('image')}
                className={`flex-1 p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
                  watermarkType === 'image' ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
              >
                <FiImage /> صورة
              </button>
            </div>
          </div>

          {watermarkType === 'text' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">نص العلامة</label>
                <input
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="سري / نسخة / اسم الشركة"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">علامة ديناميكية</label>
                <select
                  value={dynamicType}
                  onChange={(e) => setDynamicType(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {dynamicOptions.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-500 cursor-pointer"
              onClick={() => watermarkRef.current?.click()}
            >
              {branding.watermark ? (
                <img src={branding.watermark} alt="" className="max-h-24 mx-auto opacity-50" />
              ) : (
                <>
                  <FiUpload className="mx-auto text-3xl text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">رفع صورة</p>
                </>
              )}
            </div>
          )}
          <input ref={watermarkRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />

          {/* Angle */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              زاوية الميل: {watermarkAngle}°
            </label>
            <input
              type="range"
              min="-90"
              max="90"
              value={watermarkAngle}
              onChange={(e) => setWatermarkAngle(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Opacity */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الشفافية: {Math.round((branding.watermark_opacity || 0.1) * 100)}%
            </label>
            <input
              type="range"
              min="0.05"
              max="0.5"
              step="0.05"
              value={branding.watermark_opacity || 0.1}
              onChange={(e) => onChange(prev => ({ ...prev, watermark_opacity: parseFloat(e.target.value) }))}
              className="w-full"
            />
          </div>

          {/* Repeat */}
          <label className="flex items-center gap-3 mt-4 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={watermarkRepeat}
              onChange={(e) => setWatermarkRepeat(e.target.checked)}
              className="w-5 h-5 text-purple-600 rounded"
            />
            <span>تكرار العلامة (Pattern)</span>
          </label>

          <button
            onClick={saveWatermarkSettings}
            className="w-full mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
          >
            <FiSave /> حفظ الإعدادات
          </button>
        </div>

        {/* Position & Preview */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">الموقع والمعاينة</h3>

          {/* Position Grid */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">موقع العلامة</label>
            <div className="grid grid-cols-3 gap-2">
              {positions.map(pos => (
                <button
                  key={pos.id}
                  onClick={() => setWatermarkPosition(pos.id)}
                  className={`p-2 text-xs rounded-lg border-2 transition-all ${
                    watermarkPosition === pos.id
                      ? 'border-purple-500 bg-purple-50 text-purple-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="relative bg-white border-2 rounded-xl overflow-hidden" style={{ height: '300px' }}>
            <div className="absolute inset-0 p-4">
              <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 w-48 bg-gray-100 rounded mb-4"></div>
              <div className="h-20 bg-gray-50 rounded mb-2"></div>
              <div className="h-3 w-40 bg-gray-100 rounded"></div>
            </div>
            
            {/* Watermark */}
            <div 
              className={`absolute pointer-events-none ${
                watermarkPosition.includes('top') ? 'top-4' : 
                watermarkPosition.includes('bottom') ? 'bottom-4' : 'top-1/2 -translate-y-1/2'
              } ${
                watermarkPosition.includes('right') ? 'right-4' : 
                watermarkPosition.includes('left') ? 'left-4' : 'left-1/2 -translate-x-1/2'
              }`}
              style={{ 
                transform: `rotate(${watermarkAngle}deg)`,
                opacity: branding.watermark_opacity || 0.1
              }}
            >
              {watermarkType === 'text' ? (
                <span className="text-4xl font-bold text-gray-400">{watermarkText}</span>
              ) : branding.watermark ? (
                <img src={branding.watermark} alt="" className="max-h-24" />
              ) : null}
            </div>
          </div>

          {/* Enable/Disable */}
          <label className="flex items-center justify-between mt-4 p-4 bg-gray-50 rounded-xl cursor-pointer">
            <span className="font-medium text-gray-800">تفعيل العلامة المائية</span>
            <input
              type="checkbox"
              checked={branding.show_watermark}
              onChange={(e) => onChange(prev => ({ ...prev, show_watermark: e.target.checked }))}
              className="w-5 h-5 text-purple-600 rounded"
            />
          </label>
        </div>
      </div>
    </motion.div>
  );
};


// Signature Manager Component
const SignatureManager = ({ branding, onChange }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureType, setSignatureType] = useState('draw');
  const [signatureName, setSignatureName] = useState('');
  const [signatureColor, setSignatureColor] = useState('#1e3a5f');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [savedSignatures, setSavedSignatures] = useState(branding.signatures || []);
  const fileRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current && signatureType === 'draw') {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = 400;
      canvas.height = 150;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Guide line
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(30, 120);
      ctx.lineTo(370, 120);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [signatureType]);

  const startDrawing = (e) => {
    if (signatureType !== 'draw') return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = signatureColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing || signatureType !== 'draw') return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(30, 120);
    ctx.lineTo(370, 120);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const generateTextSignature = () => {
    if (!signatureName) {
      toast.error('أدخل الاسم أولاً');
      return;
    }
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = signatureColor;
    ctx.font = 'italic 36px "Brush Script MT", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signatureName, 200, 75);
    
    toast.success('تم توليد التوقيع النصي');
  };

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.8;
        const x = (canvas.width - img.width * scale) / 2;
        const y = (canvas.height - img.height * scale) / 2;
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      };
      img.src = reader.result;
      toast.success('تم رفع التوقيع');
    };
    reader.readAsDataURL(file);
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    
    const newSignature = {
      id: Date.now(),
      name: signatureName || `توقيع ${savedSignatures.length + 1}`,
      data: dataUrl,
      createdAt: new Date().toISOString()
    };
    
    const updated = [...savedSignatures, newSignature];
    setSavedSignatures(updated);
    onChange(prev => ({ ...prev, signatures: updated, signature: dataUrl }));
    toast.success('تم حفظ التوقيع');
  };

  const deleteSignature = (id) => {
    const updated = savedSignatures.filter(s => s.id !== id);
    setSavedSignatures(updated);
    onChange(prev => ({ ...prev, signatures: updated }));
    toast.success('تم حذف التوقيع');
  };

  const useSignature = (signature) => {
    onChange(prev => ({ ...prev, signature: signature.data }));
    toast.success('تم تعيين التوقيع');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Signature Creator */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <FiEdit3 className="text-purple-600" />
            إنشاء توقيع جديد
          </h3>

          {/* Type Selection */}
          <div className="flex gap-2 mb-4">
            {[
              { id: 'draw', label: 'رسم', icon: FiEdit3 },
              { id: 'text', label: 'نصي', icon: FiType },
              { id: 'upload', label: 'رفع', icon: FiUpload }
            ].map(type => (
              <button
                key={type.id}
                onClick={() => setSignatureType(type.id)}
                className={`flex-1 p-3 rounded-lg border-2 flex items-center justify-center gap-2 ${
                  signatureType === type.id ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
              >
                <type.icon /> {type.label}
              </button>
            ))}
          </div>

          {/* Canvas */}
          <div className="border-2 border-gray-300 rounded-xl overflow-hidden bg-white">
            <canvas
              ref={canvasRef}
              className="w-full cursor-crosshair touch-none"
              style={{ height: '150px' }}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
          </div>

          {/* Controls */}
          <div className="mt-4 space-y-3">
            {signatureType === 'text' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={signatureName}
                  onChange={(e) => setSignatureName(e.target.value)}
                  className="flex-1 px-4 py-2 border rounded-lg"
                  placeholder="أدخل الاسم للتوقيع"
                />
                <button
                  onClick={generateTextSignature}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  توليد
                </button>
              </div>
            )}

            {signatureType === 'upload' && (
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 flex items-center justify-center gap-2"
              >
                <FiUpload /> رفع صورة التوقيع
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">اللون:</span>
                <input
                  type="color"
                  value={signatureColor}
                  onChange={(e) => setSignatureColor(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">السُمك:</span>
                <input
                  type="range"
                  min="1"
                  max="8"
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(parseInt(e.target.value))}
                  className="w-20"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={clearCanvas}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 flex items-center justify-center gap-2"
              >
                <FiTrash2 /> مسح
              </button>
              <button
                onClick={saveSignature}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
              >
                <FiSave /> حفظ
              </button>
            </div>
          </div>
        </div>

        {/* Saved Signatures */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">التوقيعات المحفوظة</h3>

          {savedSignatures.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <FiEdit3 className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">لا توجد توقيعات محفوظة</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {savedSignatures.map(sig => (
                <div
                  key={sig.id}
                  className={`p-3 border rounded-xl flex items-center justify-between ${
                    branding.signature === sig.data ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img src={sig.data} alt="" className="h-12 bg-white rounded border" />
                    <div>
                      <p className="font-medium text-gray-800">{sig.name}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(sig.createdAt).toLocaleDateString('ar-SA')}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => useSignature(sig)}
                      className={`p-2 rounded-lg ${
                        branding.signature === sig.data
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                    >
                      <FiCheck />
                    </button>
                    <button
                      onClick={() => deleteSignature(sig.id)}
                      className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Current Signature */}
          {branding.signature && (
            <div className="mt-4 p-4 bg-green-50 rounded-xl border border-green-200">
              <p className="text-sm text-green-700 mb-2 flex items-center gap-2">
                <FiCheck /> التوقيع الحالي
              </p>
              <img src={branding.signature} alt="" className="max-h-16 bg-white rounded border" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};


// Full Preview Component
const FullPreview = ({ branding }) => {
  const [previewType, setPreviewType] = useState('report');
  const [previewMode, setPreviewMode] = useState('light');

  const previewTypes = [
    { id: 'report', label: 'تقرير', icon: FiFileText },
    { id: 'receipt', label: 'إيصال', icon: FiPrinter },
    { id: 'header', label: 'ترويسة', icon: FiImage }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Controls */}
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <div className="flex gap-2">
          {previewTypes.map(type => (
            <button
              key={type.id}
              onClick={() => setPreviewType(type.id)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                previewType === type.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <type.icon /> {type.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setPreviewMode('light')}
            className={`p-2 rounded-lg ${previewMode === 'light' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100'}`}
          >
            <FiSun />
          </button>
          <button
            onClick={() => setPreviewMode('dark')}
            className={`p-2 rounded-lg ${previewMode === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-100'}`}
          >
            <FiMoon />
          </button>
        </div>
      </div>

      {/* Preview Container */}
      <div className={`rounded-xl overflow-hidden shadow-lg ${previewMode === 'dark' ? 'bg-gray-900' : 'bg-gray-100'} p-8`}>
        <div className="bg-white rounded-lg shadow-lg overflow-hidden max-w-2xl mx-auto relative" style={{ minHeight: '600px' }}>
          
          {/* Watermark */}
          {branding.show_watermark && (
            <div 
              className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
              style={{ opacity: branding.watermark_opacity || 0.1 }}
            >
              {branding.watermark ? (
                <img 
                  src={branding.watermark} 
                  alt="" 
                  className="max-w-[300px]"
                  style={{ transform: `rotate(${branding.watermark_angle || -45}deg)` }}
                />
              ) : branding.watermark_text ? (
                <span 
                  className="text-6xl font-bold text-gray-400"
                  style={{ transform: `rotate(${branding.watermark_angle || -45}deg)` }}
                >
                  {branding.watermark_text}
                </span>
              ) : null}
            </div>
          )}

          {/* Header */}
          <div className="p-6 border-b" style={{ backgroundColor: `${branding.primary_color}10` }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {branding.logo && (
                  <img src={branding.logo} alt="Logo" className="h-16" />
                )}
                <div>
                  <h1 className="text-2xl font-bold" style={{ color: branding.primary_color }}>
                    {branding.company_name || 'اسم الشركة'}
                  </h1>
                  {branding.company_name_en && (
                    <p className="text-gray-500 text-sm">{branding.company_name_en}</p>
                  )}
                  {branding.company_slogan && (
                    <p className="text-gray-600 text-sm mt-1">{branding.company_slogan}</p>
                  )}
                </div>
              </div>
              <div className="text-left text-sm text-gray-500">
                <p>التاريخ: {new Date().toLocaleDateString('ar-SA')}</p>
                <p>رقم المستند: #12345</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {previewType === 'report' && (
              <>
                <h2 className="text-xl font-bold text-gray-800 mb-4">تقرير المدفوعات الشهري</h2>
                <p className="text-gray-600 mb-4">الفترة: من 01/12/2024 إلى 31/12/2024</p>
                
                <table className="w-full border-collapse mb-6">
                  <thead>
                    <tr style={{ backgroundColor: `${branding.primary_color}20` }}>
                      <th className="border p-3 text-right">السائق</th>
                      <th className="border p-3 text-right">المبلغ</th>
                      <th className="border p-3 text-right">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { name: 'أحمد محمد', amount: '1,500', status: 'مدفوع' },
                      { name: 'خالد علي', amount: '2,000', status: 'معلق' },
                      { name: 'سعيد أحمد', amount: '1,800', status: 'مدفوع' }
                    ].map((row, i) => (
                      <tr key={i}>
                        <td className="border p-3">{row.name}</td>
                        <td className="border p-3">{row.amount} ر.س</td>
                        <td className="border p-3">
                          <span className={`px-2 py-1 rounded text-sm ${
                            row.status === 'مدفوع' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="p-4 rounded-lg" style={{ backgroundColor: `${branding.primary_color}10` }}>
                    <p className="text-sm text-gray-600">الإجمالي</p>
                    <p className="text-2xl font-bold" style={{ color: branding.primary_color }}>5,300 ر.س</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">المدفوع</p>
                    <p className="text-2xl font-bold text-green-600">3,300 ر.س</p>
                  </div>
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <p className="text-sm text-gray-600">المعلق</p>
                    <p className="text-2xl font-bold text-yellow-600">2,000 ر.س</p>
                  </div>
                </div>
              </>
            )}

            {previewType === 'receipt' && (
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-800 mb-2">إيصال استلام</h2>
                <p className="text-gray-500 mb-6">رقم: REC-2024-001</p>
                
                <div className="text-right space-y-3 mb-6">
                  <p><strong>استلمت من:</strong> أحمد محمد علي</p>
                  <p><strong>المبلغ:</strong> 1,500 ريال سعودي</p>
                  <p><strong>وذلك عن:</strong> إيجار شهر ديسمبر 2024</p>
                  <p><strong>طريقة الدفع:</strong> تحويل بنكي</p>
                </div>
              </div>
            )}

            {previewType === 'header' && (
              <div className="text-center py-12">
                <p className="text-gray-500">معاينة الترويسة الرسمية</p>
                <div className="mt-8 border-t pt-8">
                  <p className="text-gray-400">محتوى المستند يظهر هنا...</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer with Stamp & Signature */}
          <div className="p-6 border-t mt-auto">
            <div className="flex justify-between items-end">
              {/* Signature */}
              <div className="text-center">
                {branding.signature && (
                  <img src={branding.signature} alt="Signature" className="h-16 mb-2" />
                )}
                <div className="border-t border-gray-300 pt-2 px-8">
                  <p className="text-sm text-gray-600">التوقيع</p>
                </div>
              </div>

              {/* Stamp */}
              {branding.show_stamp && branding.stamp && (
                <div className="opacity-80">
                  <img src={branding.stamp} alt="Stamp" className="h-24" />
                </div>
              )}
            </div>

            {/* Footer Text */}
            {branding.print_footer && (
              <div className="mt-6 pt-4 border-t text-center text-sm text-gray-500">
                {branding.print_footer}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Export Button */}
      <div className="flex justify-center">
        <button
          onClick={() => toast.info('سيتم تصدير المعاينة كصورة')}
          className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
        >
          <FiDownload /> تصدير كصورة
        </button>
      </div>
    </motion.div>
  );
};

export default AdvancedBrandingSettings;
