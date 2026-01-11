import { useState, useEffect } from 'react';
import { 
  FiSettings, FiImage, FiType, FiLayout, FiSave, FiEye, 
  FiMove, FiAlignLeft, FiAlignCenter, FiAlignRight,
  FiUpload, FiTrash2, FiPlus, FiX, FiCheck
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const ReportCustomizer = ({ isOpen, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState('header');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(false);
  
  // إعدادات التقرير
  const [settings, setSettings] = useState({
    // الترويسة
    header: {
      show: true,
      logo: { show: true, position: 'right', size: 80, url: '' },
      companyName: { show: true, position: 'center', fontSize: 24, fontWeight: 'bold' },
      companyInfo: { show: true, position: 'center', fontSize: 12 },
      reportTitle: { show: true, position: 'center', fontSize: 18, fontWeight: 'bold' },
      date: { show: true, position: 'left', fontSize: 12 },
      backgroundColor: '#ffffff',
      borderBottom: true,
      borderColor: '#e5e7eb',
      padding: 20,
    },
    // الختم والتوقيع
    stamp: {
      show: true,
      position: 'bottom-left', // bottom-left, bottom-center, bottom-right
      image: '',
      size: 100,
      opacity: 0.8,
      rotation: -15,
    },
    signature: {
      show: true,
      position: 'bottom-right',
      label: 'التوقيع',
      name: '',
      title: '',
      showLine: true,
      lineWidth: 150,
    },
    // التذييل
    footer: {
      show: true,
      text: '',
      position: 'center',
      fontSize: 10,
      showPageNumber: true,
      showDate: true,
      backgroundColor: '#f9fafb',
      borderTop: true,
      padding: 15,
    },
    // الجدول
    table: {
      headerBg: '#3b82f6',
      headerColor: '#ffffff',
      headerFontSize: 12,
      rowBg: '#ffffff',
      altRowBg: '#f9fafb',
      rowFontSize: 11,
      borderColor: '#e5e7eb',
      showBorders: true,
      cellPadding: 8,
    },
    // الألوان العامة
    colors: {
      primary: '#3b82f6',
      secondary: '#6b7280',
      success: '#10b981',
      warning: '#f59e0b',
      danger: '#ef4444',
      text: '#1f2937',
    },
    // الخطوط
    fonts: {
      family: 'Cairo, sans-serif',
      rtl: true,
    },
    // الهوامش
    margins: {
      top: 20,
      right: 20,
      bottom: 20,
      left: 20,
    },
    // حجم الورقة
    paper: {
      size: 'A4',
      orientation: 'portrait',
    },
  });

  useEffect(() => {
    if (isOpen) loadSettings();
  }, [isOpen]);

  const loadSettings = async () => {
    try {
      const saved = localStorage.getItem('reportSettings');
      if (saved) setSettings(JSON.parse(saved));
      
      try {
        const res = await api.get('/settings/report-template');
        if (res.data) setSettings(prev => ({ ...prev, ...res.data }));
      } catch (e) { console.log('Using local settings'); }
    } catch (e) { console.error(e); }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      localStorage.setItem('reportSettings', JSON.stringify(settings));
      try {
        await api.put('/settings/report-template', settings);
      } catch (e) { console.log('Saved locally'); }
      toast.success('تم حفظ إعدادات التقرير');
      onSave?.(settings);
      onClose();
    } catch (e) {
      toast.error('خطأ في الحفظ');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      if (field === 'logo') {
        setSettings(prev => ({
          ...prev,
          header: { ...prev.header, logo: { ...prev.header.logo, url: reader.result } }
        }));
      } else if (field === 'stamp') {
        setSettings(prev => ({
          ...prev,
          stamp: { ...prev.stamp, image: reader.result }
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const tabs = [
    { id: 'header', label: 'الترويسة', icon: FiLayout },
    { id: 'stamp', label: 'الختم والتوقيع', icon: FiImage },
    { id: 'footer', label: 'التذييل', icon: FiType },
    { id: 'table', label: 'الجدول', icon: FiLayout },
    { id: 'colors', label: 'الألوان', icon: FiSettings },
    { id: 'paper', label: 'الورقة', icon: FiLayout },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FiSettings className="text-primary-600" /> تخصيص التقارير
          </h2>      
    <div className="flex items-center gap-2">
            <button onClick={() => setPreview(!preview)} className="btn-secondary flex items-center gap-2">
              <FiEye /> {preview ? 'إخفاء المعاينة' : 'معاينة'}
            </button>
            <button onClick={handleSave} disabled={loading} className="btn-primary flex items-center gap-2">
              <FiSave /> حفظ
            </button>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <FiX className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Tabs */}
          <div className="w-48 border-l bg-gray-50 p-2 space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  activeTab === tab.id ? 'bg-primary-600 text-white' : 'hover:bg-gray-200'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="text-sm">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* الترويسة */}
            {activeTab === 'header' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">إعدادات الترويسة</h3>
                
                {/* الشعار */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-medium">الشعار</label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.header.logo.show}
                        onChange={e => setSettings(prev => ({
                          ...prev, header: { ...prev.header, logo: { ...prev.header.logo, show: e.target.checked } }
                        }))} className="rounded" />
                      <span className="text-sm">إظهار</span>
                    </label>
                  </div>
                  
                  {settings.header.logo.show && (
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm mb-1">الصورة</label>
                        <div className="flex items-center gap-2">
                          {settings.header.logo.url && (
                            <img src={settings.header.logo.url} alt="Logo" className="w-12 h-12 object-contain border rounded" />
                          )}
                          <label className="btn-secondary text-sm cursor-pointer">
                            <FiUpload className="inline ml-1" /> رفع
                            <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'logo')} className="hidden" />
                          </label>
                        </div>
                      </div> 
                     <div>
                        <label className="block text-sm mb-1">الموضع</label>
                        <select value={settings.header.logo.position}
                          onChange={e => setSettings(prev => ({
                            ...prev, header: { ...prev.header, logo: { ...prev.header.logo, position: e.target.value } }
                          }))} className="input-field">
                          <option value="right">يمين</option>
                          <option value="center">وسط</option>
                          <option value="left">يسار</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الحجم (px)</label>
                        <input type="number" value={settings.header.logo.size}
                          onChange={e => setSettings(prev => ({
                            ...prev, header: { ...prev.header, logo: { ...prev.header.logo, size: parseInt(e.target.value) } }
                          }))} className="input-field" min={30} max={200} />
                      </div>
                    </div>
                  )}
                </div>

                {/* اسم الشركة */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-medium">اسم الشركة</label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.header.companyName.show}
                        onChange={e => setSettings(prev => ({
                          ...prev, header: { ...prev.header, companyName: { ...prev.header.companyName, show: e.target.checked } }
                        }))} className="rounded" />
                      <span className="text-sm">إظهار</span>
                    </label>
                  </div>
                  
                  {settings.header.companyName.show && (
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm mb-1">الموضع</label>
                        <select value={settings.header.companyName.position}
                          onChange={e => setSettings(prev => ({
                            ...prev, header: { ...prev.header, companyName: { ...prev.header.companyName, position: e.target.value } }
                          }))} className="input-field">
                          <option value="right">يمين</option>
                          <option value="center">وسط</option>
                          <option value="left">يسار</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">حجم الخط</label>
                        <input type="number" value={settings.header.companyName.fontSize}
                          onChange={e => setSettings(prev => ({
                            ...prev, header: { ...prev.header, companyName: { ...prev.header.companyName, fontSize: parseInt(e.target.value) } }
                          }))} className="input-field" min={12} max={48} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
  
          {/* الختم والتوقيع */}
            {activeTab === 'stamp' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">إعدادات الختم والتوقيع</h3>
                
                {/* الختم */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-medium">الختم</label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.stamp.show}
                        onChange={e => setSettings(prev => ({
                          ...prev, stamp: { ...prev.stamp, show: e.target.checked }
                        }))} className="rounded" />
                      <span className="text-sm">إظهار</span>
                    </label>
                  </div>
                  
                  {settings.stamp.show && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm mb-1">صورة الختم</label>
                        <div className="flex items-center gap-2">
                          {settings.stamp.image && (
                            <img src={settings.stamp.image} alt="Stamp" className="w-16 h-16 object-contain border rounded" />
                          )}
                          <label className="btn-secondary text-sm cursor-pointer">
                            <FiUpload className="inline ml-1" /> رفع
                            <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'stamp')} className="hidden" />
                          </label>
                          {settings.stamp.image && (
                            <button onClick={() => setSettings(prev => ({ ...prev, stamp: { ...prev.stamp, image: '' } }))}
                              className="p-2 text-red-600 hover:bg-red-50 rounded">
                              <FiTrash2 />
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الموضع</label>
                        <select value={settings.stamp.position}
                          onChange={e => setSettings(prev => ({
                            ...prev, stamp: { ...prev.stamp, position: e.target.value }
                          }))} className="input-field">
                          <option value="bottom-left">أسفل يسار</option>
                          <option value="bottom-center">أسفل وسط</option>
                          <option value="bottom-right">أسفل يمين</option>
                          <option value="top-left">أعلى يسار</option>
                          <option value="top-right">أعلى يمين</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الحجم (px)</label>
                        <input type="range" min={50} max={200} value={settings.stamp.size}
                          onChange={e => setSettings(prev => ({
                            ...prev, stamp: { ...prev.stamp, size: parseInt(e.target.value) }
                          }))} className="w-full" />
                        <span className="text-sm text-gray-500">{settings.stamp.size}px</span>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الشفافية</label>
                        <input type="range" min={0.1} max={1} step={0.1} value={settings.stamp.opacity}
                          onChange={e => setSettings(prev => ({
                            ...prev, stamp: { ...prev.stamp, opacity: parseFloat(e.target.value) }
                          }))} className="w-full" />
                        <span className="text-sm text-gray-500">{Math.round(settings.stamp.opacity * 100)}%</span>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الدوران (درجة)</label>
                        <input type="range" min={-45} max={45} value={settings.stamp.rotation}
                          onChange={e => setSettings(prev => ({
                            ...prev, stamp: { ...prev.stamp, rotation: parseInt(e.target.value) }
                          }))} className="w-full" />
                        <span className="text-sm text-gray-500">{settings.stamp.rotation}°</span>
                      </div>
                    </div>
                  )}
                </div>
           
     {/* التوقيع */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-medium">التوقيع</label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.signature.show}
                        onChange={e => setSettings(prev => ({
                          ...prev, signature: { ...prev.signature, show: e.target.checked }
                        }))} className="rounded" />
                      <span className="text-sm">إظهار</span>
                    </label>
                  </div>
                  
                  {settings.signature.show && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm mb-1">الموضع</label>
                        <select value={settings.signature.position}
                          onChange={e => setSettings(prev => ({
                            ...prev, signature: { ...prev.signature, position: e.target.value }
                          }))} className="input-field">
                          <option value="bottom-left">أسفل يسار</option>
                          <option value="bottom-center">أسفل وسط</option>
                          <option value="bottom-right">أسفل يمين</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm mb-1">العنوان</label>
                        <input type="text" value={settings.signature.label}
                          onChange={e => setSettings(prev => ({
                            ...prev, signature: { ...prev.signature, label: e.target.value }
                          }))} className="input-field" placeholder="التوقيع" />
                      </div>
                      <div>
                        <label className="block text-sm mb-1">الاسم</label>
                        <input type="text" value={settings.signature.name}
                          onChange={e => setSettings(prev => ({
                            ...prev, signature: { ...prev.signature, name: e.target.value }
                          }))} className="input-field" placeholder="اسم الموقع" />
                      </div>
                      <div>
                        <label className="block text-sm mb-1">المسمى الوظيفي</label>
                        <input type="text" value={settings.signature.title}
                          onChange={e => setSettings(prev => ({
                            ...prev, signature: { ...prev.signature, title: e.target.value }
                          }))} className="input-field" placeholder="المدير العام" />
                      </div>
                      <div>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={settings.signature.showLine}
                            onChange={e => setSettings(prev => ({
                              ...prev, signature: { ...prev.signature, showLine: e.target.checked }
                            }))} className="rounded" />
                          <span className="text-sm">إظهار خط التوقيع</span>
                        </label>
                      </div>
                      {settings.signature.showLine && (
                        <div>
                          <label className="block text-sm mb-1">عرض الخط (px)</label>
                          <input type="number" value={settings.signature.lineWidth}
                            onChange={e => setSettings(prev => ({
                              ...prev, signature: { ...prev.signature, lineWidth: parseInt(e.target.value) }
                            }))} className="input-field" min={50} max={300} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
        
    {/* التذييل */}
            {activeTab === 'footer' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">إعدادات التذييل</h3>
                
                <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="font-medium">التذييل</label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.footer.show}
                        onChange={e => setSettings(prev => ({
                          ...prev, footer: { ...prev.footer, show: e.target.checked }
                        }))} className="rounded" />
                      <span className="text-sm">إظهار</span>
                    </label>
                  </div>
                  
                  {settings.footer.show && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm mb-1">نص التذييل</label>
                        <textarea value={settings.footer.text}
                          onChange={e => setSettings(prev => ({
                            ...prev, footer: { ...prev.footer, text: e.target.value }
                          }))} className="input-field" rows={2} placeholder="جميع الحقوق محفوظة..." />
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm mb-1">الموضع</label>
                          <select value={settings.footer.position}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, position: e.target.value }
                            }))} className="input-field">
                            <option value="right">يمين</option>
                            <option value="center">وسط</option>
                            <option value="left">يسار</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm mb-1">حجم الخط</label>
                          <input type="number" value={settings.footer.fontSize}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, fontSize: parseInt(e.target.value) }
                            }))} className="input-field" min={8} max={16} />
                        </div>
                        <div>
                          <label className="block text-sm mb-1">لون الخلفية</label>
                          <input type="color" value={settings.footer.backgroundColor}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, backgroundColor: e.target.value }
                            }))} className="w-full h-10 rounded cursor-pointer" />
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={settings.footer.showPageNumber}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, showPageNumber: e.target.checked }
                            }))} className="rounded" />
                          <span className="text-sm">رقم الصفحة</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={settings.footer.showDate}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, showDate: e.target.checked }
                            }))} className="rounded" />
                          <span className="text-sm">التاريخ</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={settings.footer.borderTop}
                            onChange={e => setSettings(prev => ({
                              ...prev, footer: { ...prev.footer, borderTop: e.target.checked }
                            }))} className="rounded" />
                          <span className="text-sm">خط علوي</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
       
     {/* الجدول */}
            {activeTab === 'table' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">إعدادات الجدول</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1">لون خلفية الترويسة</label>
                    <input type="color" value={settings.table.headerBg}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, headerBg: e.target.value }
                      }))} className="w-full h-10 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">لون نص الترويسة</label>
                    <input type="color" value={settings.table.headerColor}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, headerColor: e.target.value }
                      }))} className="w-full h-10 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">لون الصفوف</label>
                    <input type="color" value={settings.table.rowBg}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, rowBg: e.target.value }
                      }))} className="w-full h-10 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">لون الصفوف البديلة</label>
                    <input type="color" value={settings.table.altRowBg}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, altRowBg: e.target.value }
                      }))} className="w-full h-10 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">حجم خط الترويسة</label>
                    <input type="number" value={settings.table.headerFontSize}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, headerFontSize: parseInt(e.target.value) }
                      }))} className="input-field" min={10} max={18} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">حجم خط الصفوف</label>
                    <input type="number" value={settings.table.rowFontSize}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, rowFontSize: parseInt(e.target.value) }
                      }))} className="input-field" min={8} max={16} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">لون الحدود</label>
                    <input type="color" value={settings.table.borderColor}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, borderColor: e.target.value }
                      }))} className="w-full h-10 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">حشوة الخلايا (px)</label>
                    <input type="number" value={settings.table.cellPadding}
                      onChange={e => setSettings(prev => ({
                        ...prev, table: { ...prev.table, cellPadding: parseInt(e.target.value) }
                      }))} className="input-field" min={4} max={20} />
                  </div>
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={settings.table.showBorders}
                    onChange={e => setSettings(prev => ({
                      ...prev, table: { ...prev.table, showBorders: e.target.checked }
                    }))} className="rounded" />
                  <span className="text-sm">إظهار الحدود</span>
                </label>
              </div>
            )}

            {/* الألوان */}
            {activeTab === 'colors' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">الألوان العامة</h3>
                
                <div className="grid grid-cols-3 gap-4">
                  {Object.entries(settings.colors).map(([key, value]) => (
                    <div key={key}>
                      <label className="block text-sm mb-1 capitalize">
                        {key === 'primary' ? 'الأساسي' : key === 'secondary' ? 'الثانوي' : 
                         key === 'success' ? 'النجاح' : key === 'warning' ? 'التحذير' : 
                         key === 'danger' ? 'الخطر' : key === 'text' ? 'النص' : key}
                      </label>
                      <input type="color" value={value}
                        onChange={e => setSettings(prev => ({
                          ...prev, colors: { ...prev.colors, [key]: e.target.value }
                        }))} className="w-full h-10 rounded cursor-pointer" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* الورقة */}
            {activeTab === 'paper' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold border-b pb-2">إعدادات الورقة</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1">حجم الورقة</label>
                    <select value={settings.paper.size}
                      onChange={e => setSettings(prev => ({
                        ...prev, paper: { ...prev.paper, size: e.target.value }
                      }))} className="input-field">
                      <option value="A4">A4</option>
                      <option value="A3">A3</option>
                      <option value="Letter">Letter</option>
                      <option value="Legal">Legal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm mb-1">الاتجاه</label>
                    <select value={settings.paper.orientation}
                      onChange={e => setSettings(prev => ({
                        ...prev, paper: { ...prev.paper, orientation: e.target.value }
                      }))} className="input-field">
                      <option value="portrait">عمودي</option>
                      <option value="landscape">أفقي</option>
                    </select>
                  </div>
                </div>

                <h4 className="font-medium mt-4">الهوامش (px)</h4>
                <div className="grid grid-cols-4 gap-4">
                  {['top', 'right', 'bottom', 'left'].map(side => (
                    <div key={side}>
                      <label className="block text-sm mb-1">
                        {side === 'top' ? 'أعلى' : side === 'right' ? 'يمين' : side === 'bottom' ? 'أسفل' : 'يسار'}
                      </label>
                      <input type="number" value={settings.margins[side]}
                        onChange={e => setSettings(prev => ({
                          ...prev, margins: { ...prev.margins, [side]: parseInt(e.target.value) }
                        }))} className="input-field" min={0} max={100} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
   
       {/* Preview Panel */}
          {preview && (
            <div className="w-96 border-r bg-gray-100 p-4 overflow-y-auto">
              <h4 className="font-bold mb-3 text-center">معاينة التقرير</h4>
              <div className="bg-white shadow-lg rounded-lg overflow-hidden" style={{ fontSize: '8px' }}>
                {/* Header Preview */}
                {settings.header.show && (
                  <div style={{ 
                    backgroundColor: settings.header.backgroundColor,
                    borderBottom: settings.header.borderBottom ? `1px solid ${settings.header.borderColor}` : 'none',
                    padding: `${settings.header.padding / 2}px`
                  }}>
                    {settings.header.logo.show && settings.header.logo.url && (
                      <div style={{ textAlign: settings.header.logo.position }}>
                        <img src={settings.header.logo.url} alt="Logo" 
                          style={{ height: settings.header.logo.size / 2, display: 'inline-block' }} />
                      </div>
                    )}
                    {settings.header.companyName.show && (
                      <div style={{ 
                        textAlign: settings.header.companyName.position,
                        fontSize: settings.header.companyName.fontSize / 2,
                        fontWeight: settings.header.companyName.fontWeight
                      }}>
                        اسم الشركة
                      </div>
                    )}
                  </div>
                )}
                
                {/* Table Preview */}
                <div className="p-2">
                  <table className="w-full" style={{ fontSize: '7px' }}>
                    <thead>
                      <tr style={{ backgroundColor: settings.table.headerBg, color: settings.table.headerColor }}>
                        <th style={{ padding: '4px' }}>العمود 1</th>
                        <th style={{ padding: '4px' }}>العمود 2</th>
                        <th style={{ padding: '4px' }}>العمود 3</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[1, 2, 3].map(i => (
                        <tr key={i} style={{ backgroundColor: i % 2 === 0 ? settings.table.altRowBg : settings.table.rowBg }}>
                          <td style={{ padding: '4px', border: settings.table.showBorders ? `1px solid ${settings.table.borderColor}` : 'none' }}>بيانات</td>
                          <td style={{ padding: '4px', border: settings.table.showBorders ? `1px solid ${settings.table.borderColor}` : 'none' }}>بيانات</td>
                          <td style={{ padding: '4px', border: settings.table.showBorders ? `1px solid ${settings.table.borderColor}` : 'none' }}>بيانات</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Stamp & Signature Preview */}
                <div className="relative p-4" style={{ minHeight: '60px' }}>
                  {settings.stamp.show && settings.stamp.image && (
                    <div style={{
                      position: 'absolute',
                      [settings.stamp.position.includes('left') ? 'left' : settings.stamp.position.includes('right') ? 'right' : 'left']: '10px',
                      [settings.stamp.position.includes('top') ? 'top' : 'bottom']: '10px',
                      opacity: settings.stamp.opacity,
                      transform: `rotate(${settings.stamp.rotation}deg)`
                    }}>
                      <img src={settings.stamp.image} alt="Stamp" style={{ width: settings.stamp.size / 3 }} />
                    </div>
                  )}
                  {settings.signature.show && (
                    <div style={{
                      position: 'absolute',
                      [settings.signature.position.includes('left') ? 'left' : settings.signature.position.includes('right') ? 'right' : 'left']: '10px',
                      bottom: '10px',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: '6px' }}>{settings.signature.label}</div>
                      {settings.signature.showLine && (
                        <div style={{ width: settings.signature.lineWidth / 3, borderBottom: '1px solid #000', margin: '5px auto' }}></div>
                      )}
                      <div style={{ fontSize: '6px' }}>{settings.signature.name || 'الاسم'}</div>
                      <div style={{ fontSize: '5px', color: '#666' }}>{settings.signature.title || 'المسمى'}</div>
                    </div>
                  )}
                </div>

                {/* Footer Preview */}
                {settings.footer.show && (
                  <div style={{
                    backgroundColor: settings.footer.backgroundColor,
                    borderTop: settings.footer.borderTop ? '1px solid #e5e7eb' : 'none',
                    padding: '5px',
                    textAlign: settings.footer.position,
                    fontSize: settings.footer.fontSize / 2
                  }}>
                    {settings.footer.text || 'نص التذييل'}
                    {settings.footer.showPageNumber && <span className="mx-2">| صفحة 1</span>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportCustomizer;