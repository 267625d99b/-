import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiFile, FiUpload, FiDownload, FiTrash2, FiEye, FiEdit2,
  FiAlertCircle, FiCheckCircle, FiClock, FiX, FiPlus,
  FiFileText, FiImage, FiFolder
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const DRIVER_DOC_TYPES = {
  national_id: { label: 'الهوية الوطنية', icon: '🪪' },
  passport: { label: 'جواز السفر', icon: '📕' },
  driving_license: { label: 'رخصة القيادة', icon: '🚗' },
  residence_permit: { label: 'الإقامة', icon: '📄' },
  work_permit: { label: 'تصريح العمل', icon: '💼' },
  medical_certificate: { label: 'الشهادة الصحية', icon: '🏥' },
  criminal_record: { label: 'السجل الجنائي', icon: '📋' },
  employment_contract: { label: 'عقد العمل', icon: '📝' },
  vehicle_assignment: { label: 'تسليم المركبة', icon: '🚙' },
  insurance_card: { label: 'بطاقة التأمين', icon: '🛡️' },
  bank_account: { label: 'الحساب البنكي', icon: '🏦' },
  photo: { label: 'صورة شخصية', icon: '📷' },
  other: { label: 'أخرى', icon: '📎' }
};

const DocumentManager = ({ entityType = 'driver', entityId, entityName }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [viewDoc, setViewDoc] = useState(null);
  const [uploadData, setUploadData] = useState({
    document_type: 'national_id',
    document_name: '',
    document_number: '',
    issue_date: '',
    expiry_date: '',
    issuing_authority: '',
    notes: '',
    file: null
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (entityId) fetchDocuments();
  }, [entityId]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/documents/${entityType}/${entityId}`);
      setDocuments(res.data);
    } catch (error) {
      console.error('خطأ في جلب المستندات:', error);
    } finally {
      setLoading(false);
    }
  };


  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadData.file) {
      toast.error('الرجاء اختيار ملف');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadData.file);
      formData.append('document_type', uploadData.document_type);
      formData.append('document_name', uploadData.document_name || DRIVER_DOC_TYPES[uploadData.document_type]?.label);
      formData.append('document_number', uploadData.document_number);
      formData.append('issue_date', uploadData.issue_date);
      formData.append('expiry_date', uploadData.expiry_date);
      formData.append('issuing_authority', uploadData.issuing_authority);
      formData.append('notes', uploadData.notes);

      await api.post(`/documents/${entityType}/${entityId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('تم رفع المستند بنجاح');
      setIsUploadOpen(false);
      setUploadData({ document_type: 'national_id', document_name: '', document_number: '', issue_date: '', expiry_date: '', issuing_authority: '', notes: '', file: null });
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'خطأ في رفع المستند');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المستند؟')) return;
    
    try {
      await api.delete(`/documents/${entityType}/${docId}`);
      toast.success('تم حذف المستند');
      fetchDocuments();
    } catch (error) {
      toast.error('خطأ في حذف المستند');
    }
  };

  const getStatusBadge = (doc) => {
    if (!doc.expiry_date) return null;
    const expiry = new Date(doc.expiry_date);
    const today = new Date();
    const daysLeft = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs flex items-center gap-1"><FiAlertCircle /> منتهي</span>;
    if (daysLeft <= 30) return <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs flex items-center gap-1"><FiClock /> {daysLeft} يوم</span>;
    return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs flex items-center gap-1"><FiCheckCircle /> ساري</span>;
  };

  const getFileIcon = (fileType) => {
    if (fileType?.includes('image')) return <FiImage className="w-8 h-8 text-blue-500" />;
    if (fileType?.includes('pdf')) return <FiFileText className="w-8 h-8 text-red-500" />;
    return <FiFile className="w-8 h-8 text-gray-500" />;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <FiFolder className="text-primary-600" />
          مستندات {entityName || (entityType === 'driver' ? 'السائق' : 'المركبة')}
          <span className="text-sm font-normal text-gray-500">({documents.length})</span>
        </h3>
        <button onClick={() => setIsUploadOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
          <FiPlus /> رفع مستند
        </button>
      </div>

      {/* Documents Grid */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <FiFolder className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">لا توجد مستندات</p>
          <button onClick={() => setIsUploadOpen(true)} className="mt-4 text-primary-600 hover:underline">
            رفع أول مستند
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  {getFileIcon(doc.file_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{DRIVER_DOC_TYPES[doc.document_type]?.icon || '📄'}</span>
                    <h4 className="font-medium text-gray-800 truncate">{doc.document_name}</h4>
                  </div>
                  <p className="text-sm text-gray-500">{DRIVER_DOC_TYPES[doc.document_type]?.label}</p>
                  {doc.document_number && <p className="text-xs text-gray-400">رقم: {doc.document_number}</p>}
                  <div className="flex items-center gap-2 mt-2">
                    {getStatusBadge(doc)}
                    <span className="text-xs text-gray-400">{formatFileSize(doc.file_size)}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-1 mt-3 pt-3 border-t">
                <button onClick={() => setViewDoc(doc)} className="p-2 hover:bg-blue-50 rounded text-blue-600" title="عرض">
                  <FiEye className="w-4 h-4" />
                </button>
                <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '')}${doc.file_url}`} download className="p-2 hover:bg-green-50 rounded text-green-600" title="تحميل">
                  <FiDownload className="w-4 h-4" />
                </a>
                <button onClick={() => handleDelete(doc.id)} className="p-2 hover:bg-red-50 rounded text-red-600" title="حذف">
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}


      {/* Upload Modal */}
      <AnimatePresence>
        {isUploadOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <FiUpload className="text-primary-600" /> رفع مستند جديد
                </h3>
                <button onClick={() => setIsUploadOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                  <FiX />
                </button>
              </div>

              <form onSubmit={handleUpload} className="p-4 space-y-4">
                {/* نوع المستند */}
                <div>
                  <label className="block text-sm font-medium mb-1">نوع المستند *</label>
                  <select
                    value={uploadData.document_type}
                    onChange={(e) => setUploadData({ ...uploadData, document_type: e.target.value })}
                    className="input-field"
                    required
                  >
                    {Object.entries(DRIVER_DOC_TYPES).map(([key, val]) => (
                      <option key={key} value={key}>{val.icon} {val.label}</option>
                    ))}
                  </select>
                </div>

                {/* الملف */}
                <div>
                  <label className="block text-sm font-medium mb-1">الملف *</label>
                  <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-primary-500 transition-colors">
                    <input
                      type="file"
                      onChange={(e) => setUploadData({ ...uploadData, file: e.target.files[0] })}
                      className="hidden"
                      id="doc-file"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                    />
                    <label htmlFor="doc-file" className="cursor-pointer">
                      {uploadData.file ? (
                        <div className="flex items-center justify-center gap-2 text-green-600">
                          <FiCheckCircle />
                          <span>{uploadData.file.name}</span>
                        </div>
                      ) : (
                        <div className="text-gray-500">
                          <FiUpload className="w-8 h-8 mx-auto mb-2" />
                          <p>اضغط لاختيار ملف</p>
                          <p className="text-xs mt-1">PDF, صور, Word, Excel (حد أقصى 10MB)</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">رقم المستند</label>
                    <input
                      type="text"
                      value={uploadData.document_number}
                      onChange={(e) => setUploadData({ ...uploadData, document_number: e.target.value })}
                      className="input-field"
                      placeholder="رقم الهوية/الرخصة..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">جهة الإصدار</label>
                    <input
                      type="text"
                      value={uploadData.issuing_authority}
                      onChange={(e) => setUploadData({ ...uploadData, issuing_authority: e.target.value })}
                      className="input-field"
                      placeholder="الأحوال المدنية..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">تاريخ الإصدار</label>
                    <input
                      type="date"
                      value={uploadData.issue_date}
                      onChange={(e) => setUploadData({ ...uploadData, issue_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">تاريخ الانتهاء</label>
                    <input
                      type="date"
                      value={uploadData.expiry_date}
                      onChange={(e) => setUploadData({ ...uploadData, expiry_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">ملاحظات</label>
                  <textarea
                    value={uploadData.notes}
                    onChange={(e) => setUploadData({ ...uploadData, notes: e.target.value })}
                    className="input-field"
                    rows={2}
                    placeholder="ملاحظات إضافية..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button type="submit" disabled={uploading} className="flex-1 btn-primary flex items-center justify-center gap-2">
                    {uploading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <FiUpload />}
                    {uploading ? 'جاري الرفع...' : 'رفع المستند'}
                  </button>
                  <button type="button" onClick={() => setIsUploadOpen(false)} className="btn-secondary">
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View Document Modal */}
      <AnimatePresence>
        {viewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setViewDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="font-bold">{viewDoc.document_name}</h3>
                <button onClick={() => setViewDoc(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                  <FiX />
                </button>
              </div>
              <div className="p-4">
                {viewDoc.file_type?.includes('image') ? (
                  <img 
                    src={`${import.meta.env.VITE_API_URL?.replace('/api', '')}${viewDoc.file_url}`} 
                    alt={viewDoc.document_name}
                    className="max-w-full max-h-[60vh] mx-auto rounded-lg"
                  />
                ) : viewDoc.file_type?.includes('pdf') ? (
                  <iframe
                    src={`${import.meta.env.VITE_API_URL?.replace('/api', '')}${viewDoc.file_url}`}
                    className="w-full h-[60vh] rounded-lg"
                    title={viewDoc.document_name}
                  />
                ) : (
                  <div className="text-center py-12">
                    <FiFile className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">لا يمكن عرض هذا الملف</p>
                    <a 
                      href={`${import.meta.env.VITE_API_URL?.replace('/api', '')}${viewDoc.file_url}`}
                      download
                      className="btn-primary mt-4 inline-flex items-center gap-2"
                    >
                      <FiDownload /> تحميل الملف
                    </a>
                  </div>
                )}
                
                <div className="mt-4 p-4 bg-gray-50 rounded-lg grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">النوع:</span>
                    <p className="font-medium">{DRIVER_DOC_TYPES[viewDoc.document_type]?.label}</p>
                  </div>
                  {viewDoc.document_number && (
                    <div>
                      <span className="text-gray-500">الرقم:</span>
                      <p className="font-medium">{viewDoc.document_number}</p>
                    </div>
                  )}
                  {viewDoc.issue_date && (
                    <div>
                      <span className="text-gray-500">تاريخ الإصدار:</span>
                      <p className="font-medium">{viewDoc.issue_date}</p>
                    </div>
                  )}
                  {viewDoc.expiry_date && (
                    <div>
                      <span className="text-gray-500">تاريخ الانتهاء:</span>
                      <p className="font-medium">{viewDoc.expiry_date}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DocumentManager;