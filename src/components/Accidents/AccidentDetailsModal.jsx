import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiUser, FiTruck, FiCalendar, FiMapPin, FiFileText, FiDollarSign, FiAlertTriangle, FiPhone, FiShield } from 'react-icons/fi';
import { fetchAccidentById, clearCurrentAccident } from '../../store/slices/accidentsSlice';
import { formatCurrency, formatDate } from '../../utils/formatters';

const AccidentDetailsModal = ({ isOpen, onClose, accidentId }) => {
  const dispatch = useDispatch();
  const { currentAccident: accident, loading } = useSelector(state => state.accidents);

  useEffect(() => {
    if (isOpen && accidentId) {
      dispatch(fetchAccidentById(accidentId));
    }
    return () => dispatch(clearCurrentAccident());
  }, [isOpen, accidentId, dispatch]);

  if (!isOpen) return null;

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'minor': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'moderate': return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'major': return 'bg-red-100 text-red-700 border-red-300';
      case 'fatal': return 'bg-red-200 text-red-800 border-red-400';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getSeverityText = (severity) => {
    switch (severity) { case 'minor': return 'بسيط'; case 'moderate': return 'متوسط'; case 'major': return 'خطير'; case 'fatal': return 'قاتل'; default: return severity; }
  };

  const getStatusText = (status) => {
    switch (status) { case 'reported': return 'مُبلغ'; case 'investigating': return 'قيد التحقيق'; case 'claim_submitted': return 'مطالبة مقدمة'; case 'resolved': return 'تم الحل'; case 'closed': return 'مغلق'; default: return status; }
  };

  const getAccidentTypeText = (type) => {
    const types = { collision: 'تصادم', rollover: 'انقلاب', hit_and_run: 'صدم وهروب', pedestrian: 'دهس', fire: 'حريق', theft: 'سرقة', vandalism: 'تخريب', natural: 'كوارث طبيعية', other: 'أخرى' };
    return types[type] || type;
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-red-500 to-red-600 text-white">
            <div className="flex items-center gap-3">
              <FiAlertTriangle className="w-6 h-6" />
              <h2 className="text-xl font-bold">تفاصيل الحادث</h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg"><FiX className="w-5 h-5" /></button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-12 h-12 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
              </div>
            ) : accident ? (
              <div className="space-y-6">
                {/* معلومات أساسية */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={`p-4 rounded-xl border-2 ${getSeverityColor(accident.severity)}`}>
                    <p className="text-sm opacity-80">درجة الخطورة</p>
                    <p className="text-2xl font-bold">{getSeverityText(accident.severity)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="text-sm text-blue-600">الحالة</p>
                    <p className="text-2xl font-bold text-blue-800">{getStatusText(accident.status)}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                    <p className="text-sm text-red-600">الأضرار المقدرة</p>
                    <p className="text-2xl font-bold text-red-800">{formatCurrency(accident.estimated_damage || 0)}</p>
                  </div>
                </div>

                {/* تفاصيل الحادث */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><FiFileText /> تفاصيل الحادث</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-gray-500">التاريخ:</span><p className="font-medium">{formatDate(accident.accident_date)}</p></div>
                    <div><span className="text-gray-500">الوقت:</span><p className="font-medium">{accident.accident_time || '-'}</p></div>
                    <div><span className="text-gray-500">النوع:</span><p className="font-medium">{getAccidentTypeText(accident.accident_type)}</p></div>
                    <div><span className="text-gray-500">نسبة الخطأ:</span><p className="font-medium">{accident.fault_percentage || 0}%</p></div>
                  </div>
                  {accident.location && <div className="mt-4 flex items-start gap-2"><FiMapPin className="text-gray-400 mt-1" /><p>{accident.location}</p></div>}
                  {accident.description && <div className="mt-4 p-3 bg-white rounded-lg"><p className="text-gray-700">{accident.description}</p></div>}
                </div>

                {/* السائق والمركبة */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 rounded-xl p-4">
                    <h3 className="font-semibold text-blue-800 mb-3 flex items-center gap-2"><FiUser /> السائق</h3>
                    <p className="font-medium text-lg">{accident.driver_name || 'غير محدد'}</p>
                    {accident.driver_phone && <p className="text-sm text-gray-600 flex items-center gap-1 mt-1"><FiPhone className="w-3 h-3" /> {accident.driver_phone}</p>}
                  </div>
                  <div className="bg-purple-50 rounded-xl p-4">
                    <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2"><FiTruck /> المركبة</h3>
                    <p className="font-medium text-lg">{accident.vehicle_make} {accident.vehicle_model}</p>
                    <p className="text-sm text-gray-600">{accident.plate_number} • {accident.vehicle_year}</p>
                  </div>
                </div>

                {/* الطرف الآخر */}
                {accident.other_party_name && (
                  <div className="bg-orange-50 rounded-xl p-4">
                    <h3 className="font-semibold text-orange-800 mb-3">الطرف الآخر</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div><span className="text-gray-500">الاسم:</span><p className="font-medium">{accident.other_party_name}</p></div>
                      <div><span className="text-gray-500">الهاتف:</span><p className="font-medium">{accident.other_party_phone || '-'}</p></div>
                      <div><span className="text-gray-500">المركبة:</span><p className="font-medium">{accident.other_party_vehicle || '-'}</p></div>
                      <div><span className="text-gray-500">التأمين:</span><p className="font-medium">{accident.other_party_insurance || '-'}</p></div>
                    </div>
                  </div>
                )}

                {/* التقرير المروري */}
                {accident.police_report_number && (
                  <div className="bg-gray-100 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">التقرير المروري</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div><span className="text-gray-500">رقم التقرير:</span><p className="font-medium">{accident.police_report_number}</p></div>
                      <div><span className="text-gray-500">تاريخ التقرير:</span><p className="font-medium">{formatDate(accident.police_report_date)}</p></div>
                    </div>
                  </div>
                )}

                {/* المطالبات التأمينية */}
                {accident.claims && accident.claims.length > 0 && (
                  <div className="bg-green-50 rounded-xl p-4">
                    <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2"><FiShield /> المطالبات التأمينية</h3>
                    <div className="space-y-3">
                      {accident.claims.map(claim => (
                        <div key={claim.id} className="bg-white rounded-lg p-3 border">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{claim.insurance_company}</p>
                              <p className="text-sm text-gray-500">رقم المطالبة: {claim.claim_number}</p>
                            </div>
                            <span className={`px-2 py-1 rounded text-xs ${claim.status === 'approved' ? 'bg-green-100 text-green-700' : claim.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                              {claim.status === 'approved' ? 'موافق' : claim.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                            <div><span className="text-gray-500">المبلغ المطالب:</span><p className="font-medium">{formatCurrency(claim.claim_amount)}</p></div>
                            <div><span className="text-gray-500">المبلغ الموافق:</span><p className="font-medium">{formatCurrency(claim.approved_amount)}</p></div>
                            <div><span className="text-gray-500">المبلغ المدفوع:</span><p className="font-medium text-green-600">{formatCurrency(claim.paid_amount)}</p></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* الصور */}
                {accident.images && accident.images.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3">صور الحادث</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {accident.images.map(img => (
                        <img key={img.id} src={img.image_url} alt={img.description || 'صورة الحادث'} className="w-full h-32 object-cover rounded-lg cursor-pointer hover:opacity-80" onClick={() => window.open(img.image_url, '_blank')} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">لم يتم العثور على الحادث</div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AccidentDetailsModal;