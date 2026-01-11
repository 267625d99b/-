import { useState } from 'react';
import { FiFileText, FiX, FiDownload, FiImage, FiEdit3, FiSettings } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { exportToWord } from '../../utils/exportUtils';

const WordExportModal = ({ isOpen, onClose, data, title, filename }) => {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState({
    companyName: 'نظام إدارة السائقين',
    subtitle: '',
    showLogo: false,
    logoUrl: '',
    showStamp: false,
    stampUrl: '',
    signatureName: '',
    signatureTitle: '',
    footerText: 'جميع الحقوق محفوظة',
    headerColor: '#0ea5e9',
    includeDate: true,
    includePageNumbers: true,
    tableStyle: 'modern' // modern, classic, minimal
  });

  const handleExport = async () => {
    if (!data || data.length === 0) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }

    setLoading(true);
    try {
      const success = await exportToWord(data, title, filename, options);
      if (success) {
        toast.success('تم تصدير التقرير إلى Word بنجاح');
        onClose();
      }
    } catch (error) {
      toast.error('خطأ في التصدير: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOptions(prev => ({ ...prev, logoUrl: reader.result, showLogo: true }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStampUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOptions(prev => ({ ...prev, stampUrl: reader.result, showStamp: true }));
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-600 to-blue-700">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FiFileText className="w-6 h-6 text-white" />
            تصدير إلى Word
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-blue-800 rounded-lg text-white">
            <FiX className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh] space-y-6">
          {/* معلومات الشركة */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FiEdit3 className="w-4 h-4 text-blue-600" />
              معلومات الشركة
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم الشركة</label>
                <input
                  type="text"
                  value={options.companyName}
                  onChange={e => setOptions(prev => ({ ...prev, companyName: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="اسم الشركة"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">العنوان الفرعي</label>
                <input
                  type="text"
                  value={options.subtitle}
                  onChange={e => setOptions(prev => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="وصف إضافي"
                />
              </div>
            </div>
          </div>

          {/* الشعار */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FiImage className="w-4 h-4 text-blue-600" />
              الشعار
            </h3>
            <div className="flex items-center gap-4">
              {options.logoUrl && (
                <img src={options.logoUrl} alt="Logo" className="w-16 h-16 object-contain border rounded" />
              )}
              <label className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer transition">
                <span className="text-sm">رفع شعار</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {options.logoUrl && (
                <button
                  onClick={() => setOptions(prev => ({ ...prev, logoUrl: '', showLogo: false }))}
                  className="text-red-600 text-sm hover:underline"
                >
                  إزالة
                </button>
              )}
            </div>
          </div>

          {/* التوقيع */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FiEdit3 className="w-4 h-4 text-blue-600" />
              التوقيع
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم الموقع</label>
                <input
                  type="text"
                  value={options.signatureName}
                  onChange={e => setOptions(prev => ({ ...prev, signatureName: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="المدير العام"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المسمى الوظيفي</label>
                <input
                  type="text"
                  value={options.signatureTitle}
                  onChange={e => setOptions(prev => ({ ...prev, signatureTitle: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="إدارة الشركة"
                />
              </div>
            </div>
          </div>

          {/* الختم */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FiImage className="w-4 h-4 text-blue-600" />
              الختم
            </h3>
            <div className="flex items-center gap-4">
              {options.stampUrl && (
                <img src={options.stampUrl} alt="Stamp" className="w-20 h-20 object-contain border rounded" />
              )}
              <label className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer transition">
                <span className="text-sm">رفع ختم</span>
                <input type="file" accept="image/*" onChange={handleStampUpload} className="hidden" />
              </label>
              {options.stampUrl && (
                <button
                  onClick={() => setOptions(prev => ({ ...prev, stampUrl: '', showStamp: false }))}
                  className="text-red-600 text-sm hover:underline"
                >
                  إزالة
                </button>
              )}
            </div>
          </div>

          {/* التذييل */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FiSettings className="w-4 h-4 text-blue-600" />
              إعدادات إضافية
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نص التذييل</label>
              <input
                type="text"
                value={options.footerText}
                onChange={e => setOptions(prev => ({ ...prev, footerText: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="جميع الحقوق محفوظة"
              />
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={options.includeDate}
                  onChange={e => setOptions(prev => ({ ...prev, includeDate: e.target.checked }))}
                  className="rounded"
                />
                <span className="text-sm">إظهار التاريخ</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={options.includePageNumbers}
                  onChange={e => setOptions(prev => ({ ...prev, includePageNumbers: e.target.checked }))}
                  className="rounded"
                />
                <span className="text-sm">أرقام الصفحات</span>
              </label>
            </div>
          </div>

          {/* نمط الجدول */}
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800">نمط الجدول</h3>
            <div className="flex gap-4">
              {['modern', 'classic', 'minimal'].map(style => (
                <button
                  key={style}
                  onClick={() => setOptions(prev => ({ ...prev, tableStyle: style }))}
                  className={`px-4 py-2 rounded-lg border-2 transition ${
                    options.tableStyle === style
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {style === 'modern' ? 'عصري' : style === 'classic' ? 'كلاسيكي' : 'بسيط'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t bg-gray-50">
          <div className="text-sm text-gray-600">
            {data?.length || 0} سجل سيتم تصديره
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border rounded-lg hover:bg-gray-100 transition"
            >
              إلغاء
            </button>
            <button
              onClick={handleExport}
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span>
                  جاري التصدير...
                </>
              ) : (
                <>
                  <FiDownload className="w-4 h-4" />
                  تصدير Word
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordExportModal;
