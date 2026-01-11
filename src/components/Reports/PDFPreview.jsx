/**
 * PDF Preview Component - مكون معاينة PDF
 */
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiX, FiPrinter, FiDownload, FiMaximize2, FiMinimize2,
  FiZoomIn, FiZoomOut, FiRotateCw, FiSettings, FiEye
} from 'react-icons/fi';
import { createPDFGenerator } from '../../utils/pdfGenerator';
import { useBranding } from '../../contexts/BrandingContext';

const PDFPreview = ({ 
  isOpen, 
  onClose, 
  data, 
  title, 
  subtitle = '',
  stats = null,
  tableOptions = {},
  footerOptions = {}
}) => {
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [orientation, setOrientation] = useState('landscape');
  const [previewHTML, setPreviewHTML] = useState('');
  const iframeRef = useRef(null);
  const { branding } = useBranding();

  // إعدادات PDF
  const [pdfConfig, setPdfConfig] = useState({
    companyName: branding?.company_name || 'نظام إدارة السائقين',
    companySlogan: branding?.company_slogan || 'إدارة احترافية لأسطول المركبات',
    logo: branding?.logo || '',
    primaryColor: branding?.primary_color || '#0ea5e9',
    showSignature: false,
    signatureName: '',
    signatureTitle: '',
    showStamp: false,
    stampUrl: ''
  });

  // توليد المعاينة
  useEffect(() => {
    if (isOpen && data) {
      const generator = createPDFGenerator({
        companyName: pdfConfig.companyName,
        companySlogan: pdfConfig.companySlogan,
        logo: pdfConfig.logo,
        primaryColor: pdfConfig.primaryColor
      });

      const html = generator.generate({
        title,
        subtitle,
        data,
        stats,
        tableOptions,
        footerOptions: {
          ...footerOptions,
          showSignature: pdfConfig.showSignature,
          signatureName: pdfConfig.signatureName,
          signatureTitle: pdfConfig.signatureTitle,
          showStamp: pdfConfig.showStamp,
          stampUrl: pdfConfig.stampUrl
        },
        orientation
      });

      setPreviewHTML(html);
    }
  }, [isOpen, data, title, subtitle, stats, pdfConfig, orientation, tableOptions, footerOptions]);

  // تحديث iframe
  useEffect(() => {
    if (iframeRef.current && previewHTML) {
      const doc = iframeRef.current.contentDocument;
      doc.open();
      doc.write(previewHTML);
      doc.close();
    }
  }, [previewHTML]);

  // طباعة
  const handlePrint = () => {
    if (iframeRef.current) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    }
  };

  // تحميل HTML
  const handleDownload = () => {
    const blob = new Blob([previewHTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}_${new Date().toISOString().split('T')[0]}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // تكبير/تصغير
  const handleZoom = (delta) => {
    setZoom(prev => Math.min(200, Math.max(50, prev + delta)));
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className={`bg-white rounded-2xl shadow-2xl flex flex-col ${
            isFullscreen ? 'w-full h-full' : 'w-[95vw] h-[90vh] max-w-7xl'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
            <div className="flex items-center gap-3">
              <FiEye className="text-blue-600 text-xl" />
              <div>
                <h2 className="text-lg font-bold text-gray-800">معاينة التقرير</h2>
                <p className="text-sm text-gray-500">{title}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-white rounded-lg border px-2 py-1">
                <button
                  onClick={() => handleZoom(-10)}
                  className="p-1 hover:bg-gray-100 rounded"
                  title="تصغير"
                >
                  <FiZoomOut className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium w-12 text-center">{zoom}%</span>
                <button
                  onClick={() => handleZoom(10)}
                  className="p-1 hover:bg-gray-100 rounded"
                  title="تكبير"
                >
                  <FiZoomIn className="w-4 h-4" />
                </button>
              </div>

              {/* Orientation */}
              <button
                onClick={() => setOrientation(o => o === 'landscape' ? 'portrait' : 'landscape')}
                className="p-2 hover:bg-white rounded-lg border transition-colors"
                title="تغيير الاتجاه"
              >
                <FiRotateCw className="w-4 h-4" />
              </button>

              {/* Settings */}
              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-lg border transition-colors ${
                  showSettings ? 'bg-blue-100 text-blue-600 border-blue-300' : 'hover:bg-white'
                }`}
                title="الإعدادات"
              >
                <FiSettings className="w-4 h-4" />
              </button>

              {/* Fullscreen */}
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-2 hover:bg-white rounded-lg border transition-colors"
                title={isFullscreen ? 'تصغير' : 'ملء الشاشة'}
              >
                {isFullscreen ? <FiMinimize2 className="w-4 h-4" /> : <FiMaximize2 className="w-4 h-4" />}
              </button>

              {/* Download */}
              <button
                onClick={handleDownload}
                className="p-2 hover:bg-green-100 text-green-600 rounded-lg border border-green-200 transition-colors"
                title="تحميل"
              >
                <FiDownload className="w-4 h-4" />
              </button>

              {/* Print */}
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiPrinter className="w-4 h-4" />
                طباعة
              </button>

              {/* Close */}
              <button
                onClick={onClose}
                className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Settings Panel */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 280, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  className="border-l bg-gray-50 overflow-y-auto"
                >
                  <div className="p-4 space-y-4">
                    <h3 className="font-semibold text-gray-700 border-b pb-2">إعدادات التقرير</h3>
                    
                    {/* Company Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">اسم الشركة</label>
                      <input
                        type="text"
                        value={pdfConfig.companyName}
                        onChange={(e) => setPdfConfig({ ...pdfConfig, companyName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                    </div>

                    {/* Slogan */}
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">الشعار</label>
                      <input
                        type="text"
                        value={pdfConfig.companySlogan}
                        onChange={(e) => setPdfConfig({ ...pdfConfig, companySlogan: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                    </div>

                    {/* Primary Color */}
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">اللون الرئيسي</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={pdfConfig.primaryColor}
                          onChange={(e) => setPdfConfig({ ...pdfConfig, primaryColor: e.target.value })}
                          className="w-10 h-10 rounded border cursor-pointer"
                        />
                        <input
                          type="text"
                          value={pdfConfig.primaryColor}
                          onChange={(e) => setPdfConfig({ ...pdfConfig, primaryColor: e.target.value })}
                          className="flex-1 px-3 py-2 border rounded-lg text-sm font-mono"
                        />
                      </div>
                    </div>

                    {/* Signature */}
                    <div className="border-t pt-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pdfConfig.showSignature}
                          onChange={(e) => setPdfConfig({ ...pdfConfig, showSignature: e.target.checked })}
                          className="rounded"
                        />
                        <span className="text-sm font-medium text-gray-600">إضافة توقيع</span>
                      </label>
                      
                      {pdfConfig.showSignature && (
                        <div className="mt-3 space-y-2">
                          <input
                            type="text"
                            placeholder="اسم الموقع"
                            value={pdfConfig.signatureName}
                            onChange={(e) => setPdfConfig({ ...pdfConfig, signatureName: e.target.value })}
                            className="w-full px-3 py-2 border rounded-lg text-sm"
                          />
                          <input
                            type="text"
                            placeholder="المسمى الوظيفي"
                            value={pdfConfig.signatureTitle}
                            onChange={(e) => setPdfConfig({ ...pdfConfig, signatureTitle: e.target.value })}
                            className="w-full px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Quick Colors */}
                    <div className="border-t pt-4">
                      <label className="block text-sm font-medium text-gray-600 mb-2">ألوان سريعة</label>
                      <div className="flex flex-wrap gap-2">
                        {['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#6366f1'].map(color => (
                          <button
                            key={color}
                            onClick={() => setPdfConfig({ ...pdfConfig, primaryColor: color })}
                            className={`w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110 ${
                              pdfConfig.primaryColor === color ? 'border-gray-800 scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Preview Area */}
            <div className="flex-1 bg-gray-200 p-4 overflow-auto">
              <div 
                className="mx-auto bg-white shadow-xl rounded-lg overflow-hidden transition-transform"
                style={{ 
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                  width: orientation === 'landscape' ? '297mm' : '210mm',
                  minHeight: orientation === 'landscape' ? '210mm' : '297mm'
                }}
              >
                <iframe
                  ref={iframeRef}
                  className="w-full h-full border-0"
                  style={{ minHeight: orientation === 'landscape' ? '210mm' : '297mm' }}
                  title="PDF Preview"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t bg-gray-50 rounded-b-2xl flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {data?.length || 0} سجل • {orientation === 'landscape' ? 'أفقي' : 'عمودي'}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
              >
                إغلاق
              </button>
              <button
                onClick={handlePrint}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
              >
                <FiPrinter className="w-4 h-4" />
                طباعة PDF
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default PDFPreview;
