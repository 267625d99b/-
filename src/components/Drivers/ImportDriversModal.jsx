import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiUpload, FiDownload, FiCheck, FiAlertCircle, FiFile, FiUsers } from 'react-icons/fi';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';

const ImportDriversModal = ({ isOpen, onClose, onImport }) => {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState([]);
  const [errors, setErrors] = useState([]);
  const [importing, setImporting] = useState(false);
  const [step, setStep] = useState(1); // 1: upload, 2: preview, 3: result

  const requiredFields = ['name', 'phone'];
  const optionalFields = ['email', 'license_number', 'license_expiry', 'national_id', 'national_id_expiry', 'nationality', 'city', 'address', 'status'];

  const fieldLabels = {
    name: 'الاسم',
    phone: 'الهاتف',
    email: 'البريد الإلكتروني',
    license_number: 'رقم الرخصة',
    license_expiry: 'انتهاء الرخصة',
    national_id: 'رقم الهوية',
    national_id_expiry: 'انتهاء الهوية',
    nationality: 'الجنسية',
    city: 'المدينة',
    address: 'العنوان',
    status: 'الحالة'
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(csv|xlsx|xls)$/i)) {
      toast.error('يرجى اختيار ملف CSV أو Excel');
      return;
    }

    setFile(selectedFile);
    parseFile(selectedFile);
  };

  const parseFile = (file) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (jsonData.length === 0) {
          toast.error('الملف فارغ');
          return;
        }

        // تحويل أسماء الأعمدة العربية للإنجليزية
        const mappedData = jsonData.map((row, index) => {
          const mapped = { _rowIndex: index + 2 }; // +2 لأن الصف الأول هو العناوين
          
          Object.keys(row).forEach(key => {
            const normalizedKey = key.trim().toLowerCase();
            
            // محاولة مطابقة الأعمدة
            if (normalizedKey.includes('اسم') || normalizedKey === 'name') mapped.name = row[key];
            else if (normalizedKey.includes('هاتف') || normalizedKey.includes('جوال') || normalizedKey === 'phone') mapped.phone = String(row[key]);
            else if (normalizedKey.includes('بريد') || normalizedKey.includes('ايميل') || normalizedKey === 'email') mapped.email = row[key];
            else if (normalizedKey.includes('رقم الرخصة') || normalizedKey === 'license_number') mapped.license_number = row[key];
            else if (normalizedKey.includes('انتهاء الرخصة') || normalizedKey === 'license_expiry') mapped.license_expiry = formatDate(row[key]);
            else if (normalizedKey.includes('رقم الهوية') || normalizedKey.includes('هوية') || normalizedKey === 'national_id') mapped.national_id = String(row[key]);
            else if (normalizedKey.includes('انتهاء الهوية') || normalizedKey === 'national_id_expiry') mapped.national_id_expiry = formatDate(row[key]);
            else if (normalizedKey.includes('جنسية') || normalizedKey === 'nationality') mapped.nationality = row[key];
            else if (normalizedKey.includes('مدينة') || normalizedKey === 'city') mapped.city = row[key];
            else if (normalizedKey.includes('عنوان') || normalizedKey === 'address') mapped.address = row[key];
            else if (normalizedKey.includes('حالة') || normalizedKey === 'status') mapped.status = mapStatus(row[key]);
          });

          return mapped;
        });

        // التحقق من البيانات
        const validationErrors = [];
        const validData = mappedData.filter((row, index) => {
          const rowErrors = [];
          
          if (!row.name || row.name.trim() === '') {
            rowErrors.push('الاسم مطلوب');
          }
          if (!row.phone || row.phone.trim() === '') {
            rowErrors.push('الهاتف مطلوب');
          }

          if (rowErrors.length > 0) {
            validationErrors.push({ row: row._rowIndex, errors: rowErrors });
            return false;
          }
          return true;
        });

        setParsedData(validData);
        setErrors(validationErrors);
        setStep(2);

      } catch (error) {
        console.error('Error parsing file:', error);
        toast.error('حدث خطأ في قراءة الملف');
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const formatDate = (value) => {
    if (!value) return '';
    
    // إذا كان رقم (Excel serial date)
    if (typeof value === 'number') {
      const date = XLSX.SSF.parse_date_code(value);
      return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
    }
    
    // إذا كان نص
    const dateStr = String(value);
    // محاولة تحويل التنسيقات المختلفة
    const formats = [
      /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
      /(\d{2})\/(\d{2})\/(\d{4})/, // DD/MM/YYYY
      /(\d{2})-(\d{2})-(\d{4})/, // DD-MM-YYYY
    ];

    for (const format of formats) {
      const match = dateStr.match(format);
      if (match) {
        if (format === formats[0]) return dateStr;
        return `${match[3]}-${match[2]}-${match[1]}`;
      }
    }
    
    return '';
  };

  const mapStatus = (value) => {
    if (!value) return 'active';
    const status = String(value).toLowerCase().trim();
    if (status.includes('نشط') || status === 'active') return 'active';
    if (status.includes('غير نشط') || status === 'inactive') return 'inactive';
    if (status.includes('موقوف') || status === 'suspended') return 'suspended';
    return 'active';
  };

  const handleImport = async () => {
    if (parsedData.length === 0) {
      toast.error('لا توجد بيانات صالحة للاستيراد');
      return;
    }

    setImporting(true);
    try {
      await onImport(parsedData);
      toast.success(`تم استيراد ${parsedData.length} سائق بنجاح`);
      handleClose();
    } catch (error) {
      toast.error('حدث خطأ أثناء الاستيراد');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setParsedData([]);
    setErrors([]);
    setStep(1);
    onClose();
  };

  const downloadTemplate = () => {
    const template = [
      {
        'الاسم': 'محمد أحمد',
        'الهاتف': '0501234567',
        'البريد الإلكتروني': 'mohammed@example.com',
        'رقم الرخصة': '1234567890',
        'انتهاء الرخصة': '2025-12-31',
        'رقم الهوية': '1234567890',
        'انتهاء الهوية': '2026-06-15',
        'الجنسية': 'سعودي',
        'المدينة': 'الرياض',
        'العنوان': 'حي النخيل',
        'الحالة': 'نشط'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'السائقين');
    XLSX.writeFile(wb, 'قالب_استيراد_السائقين.xlsx');
    toast.success('تم تحميل القالب');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <FiUpload className="text-2xl text-white" />
                <div>
                  <h2 className="text-xl font-bold">استيراد السائقين</h2>
                  <p className="text-sm opacity-90">استيراد من ملف Excel أو CSV</p>
                </div>
              </div>
              <button onClick={handleClose} className="p-2 hover:bg-green-800 rounded-lg transition-colors">
                <FiX className="text-xl text-white" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              {/* Step 1: Upload */}
              {step === 1 && (
                <div className="space-y-6">
                  {/* Download Template */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-blue-800">تحميل القالب</h4>
                        <p className="text-sm text-blue-600">حمّل قالب Excel لمعرفة التنسيق المطلوب</p>
                      </div>
                      <button
                        onClick={downloadTemplate}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                      >
                        <FiDownload /> تحميل القالب
                      </button>
                    </div>
                  </div>

                  {/* Upload Area */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors"
                  >
                    <FiUpload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-lg font-medium text-gray-700 mb-2">اسحب الملف هنا أو انقر للاختيار</p>
                    <p className="text-sm text-gray-500">يدعم ملفات Excel (.xlsx, .xls) و CSV</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>

                  {/* Instructions */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-800 mb-3">الحقول المطلوبة:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {requiredFields.map(field => (
                        <span key={field} className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                          {fieldLabels[field]} *
                        </span>
                      ))}
                      {optionalFields.map(field => (
                        <span key={field} className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-sm">
                          {fieldLabels[field]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Preview */}
              {step === 2 && (
                <div className="space-y-4">
                  {/* Summary */}
                  <div className="flex gap-4">
                    <div className="flex-1 bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center gap-3">
                        <FiCheck className="text-green-600 text-2xl" />
                        <div>
                          <p className="text-2xl font-bold text-green-700">{parsedData.length}</p>
                          <p className="text-sm text-green-600">سجل صالح للاستيراد</p>
                        </div>
                      </div>
                    </div>
                    {errors.length > 0 && (
                      <div className="flex-1 bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                          <FiAlertCircle className="text-red-600 text-2xl" />
                          <div>
                            <p className="text-2xl font-bold text-red-700">{errors.length}</p>
                            <p className="text-sm text-red-600">سجل به أخطاء</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Errors */}
                  {errors.length > 0 && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h4 className="font-medium text-red-800 mb-2">الأخطاء:</h4>
                      <ul className="space-y-1 text-sm text-red-600 max-h-32 overflow-y-auto">
                        {errors.map((err, i) => (
                          <li key={i}>صف {err.row}: {err.errors.join(', ')}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Preview Table */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b">
                      <h4 className="font-medium text-gray-800">معاينة البيانات (أول 10 سجلات)</h4>
                    </div>
                    <div className="overflow-x-auto max-h-64">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 sticky top-0">
                          <tr>
                            <th className="px-3 py-2 text-right">#</th>
                            <th className="px-3 py-2 text-right">الاسم</th>
                            <th className="px-3 py-2 text-right">الهاتف</th>
                            <th className="px-3 py-2 text-right">البريد</th>
                            <th className="px-3 py-2 text-right">رقم الهوية</th>
                            <th className="px-3 py-2 text-right">الجنسية</th>
                            <th className="px-3 py-2 text-right">الحالة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {parsedData.slice(0, 10).map((row, i) => (
                            <tr key={i} className="hover:bg-gray-50">
                              <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                              <td className="px-3 py-2 font-medium">{row.name}</td>
                              <td className="px-3 py-2">{row.phone}</td>
                              <td className="px-3 py-2">{row.email || '-'}</td>
                              <td className="px-3 py-2">{row.national_id || '-'}</td>
                              <td className="px-3 py-2">{row.nationality || '-'}</td>
                              <td className="px-3 py-2">
                                <span className={`px-2 py-0.5 rounded-full text-xs ${
                                  row.status === 'active' ? 'bg-green-100 text-green-700' :
                                  row.status === 'suspended' ? 'bg-red-100 text-red-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {row.status === 'active' ? 'نشط' : row.status === 'suspended' ? 'موقوف' : 'غير نشط'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {parsedData.length > 10 && (
                      <div className="bg-gray-50 px-4 py-2 text-center text-sm text-gray-500 border-t">
                        و {parsedData.length - 10} سجل آخر...
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 border-t px-6 py-4 flex gap-3">
              {step === 1 && (
                <button onClick={handleClose} className="flex-1 btn-secondary py-3">
                  إلغاء
                </button>
              )}
              {step === 2 && (
                <>
                  <button
                    onClick={() => { setStep(1); setFile(null); setParsedData([]); setErrors([]); }}
                    className="btn-secondary py-3 px-6"
                  >
                    رجوع
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={parsedData.length === 0 || importing}
                    className="flex-1 btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {importing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        جاري الاستيراد...
                      </>
                    ) : (
                      <>
                        <FiUsers /> استيراد {parsedData.length} سائق
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ImportDriversModal;
