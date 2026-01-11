import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiSave, FiFileText } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { createViolation, updateViolation, fetchViolations } from '../../store/slices/accidentsSlice';

const violationTypes = [
  { value: 'speeding', label: 'تجاوز السرعة', points: 2 },
  { value: 'red_light', label: 'قطع إشارة حمراء', points: 6 },
  { value: 'wrong_way', label: 'السير عكس الاتجاه', points: 6 },
  { value: 'no_seatbelt', label: 'عدم ربط حزام الأمان', points: 2 },
  { value: 'phone_use', label: 'استخدام الهاتف', points: 4 },
  { value: 'illegal_parking', label: 'وقوف خاطئ', points: 1 },
  { value: 'no_license', label: 'قيادة بدون رخصة', points: 8 },
  { value: 'expired_license', label: 'رخصة منتهية', points: 4 },
  { value: 'reckless_driving', label: 'قيادة متهورة', points: 6 },
  { value: 'dui', label: 'القيادة تحت تأثير مسكر', points: 24 },
  { value: 'other', label: 'أخرى', points: 0 },
];

const inputClass = "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent";

const ViolationModal = ({ isOpen, onClose, violation, drivers, vehicles }) => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    driver_id: '', vehicle_id: '', violation_date: '', violation_time: '',
    violation_type: '', violation_code: '', location: '', description: '',
    fine_amount: 0, points: 0, notes: ''
  });

  useEffect(() => {
    if (violation) {
      setFormData({
        driver_id: violation.driver_id || '',
        vehicle_id: violation.vehicle_id || '',
        violation_date: violation.violation_date || '',
        violation_time: violation.violation_time || '',
        violation_type: violation.violation_type || '',
        violation_code: violation.violation_code || '',
        location: violation.location || '',
        description: violation.description || '',
        fine_amount: violation.fine_amount || 0,
        points: violation.points || 0,
        notes: violation.notes || ''
      });
    } else {
      setFormData({
        driver_id: '', vehicle_id: '',
        violation_date: new Date().toISOString().split('T')[0],
        violation_time: '', violation_type: '', violation_code: '',
        location: '', description: '', fine_amount: 0, points: 0, notes: ''
      });
    }
  }, [violation, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'violation_type') {
      const type = violationTypes.find(t => t.value === value);
      if (type) {
        setFormData(prev => ({ ...prev, points: type.points }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.violation_date || !formData.violation_type) {
      toast.error('يرجى إدخال البيانات المطلوبة');
      return;
    }

    setLoading(true);
    try {
      if (violation) {
        await dispatch(updateViolation({ id: violation.id, data: formData })).unwrap();
        toast.success('تم تحديث المخالفة بنجاح');
      } else {
        await dispatch(createViolation(formData)).unwrap();
        toast.success('تم تسجيل المخالفة بنجاح');
      }
      dispatch(fetchViolations());
      onClose();
    } catch (error) {
      toast.error(error || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-orange-500 to-orange-600 text-white">
            <div className="flex items-center gap-3">
              <FiFileText className="w-6 h-6" />
              <h2 className="text-xl font-bold">
                {violation ? 'تعديل المخالفة' : 'تسجيل مخالفة جديدة'}
              </h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
              <FiX className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">السائق</label>
                <select name="driver_id" value={formData.driver_id} onChange={handleChange} className={inputClass}>
                  <option value="">اختر السائق</option>
                  {drivers?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المركبة</label>
                <select name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} className={inputClass}>
                  <option value="">اختر المركبة</option>
                  {vehicles?.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} - {v.plate_number}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ المخالفة *</label>
                <input type="date" name="violation_date" value={formData.violation_date} onChange={handleChange} className={inputClass} required />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">وقت المخالفة</label>
                <input type="time" name="violation_time" value={formData.violation_time} onChange={handleChange} className={inputClass} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع المخالفة *</label>
                <select name="violation_type" value={formData.violation_type} onChange={handleChange} className={inputClass} required>
                  <option value="">اختر نوع المخالفة</option>
                  {violationTypes.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم المخالفة</label>
                <input type="text" name="violation_code" value={formData.violation_code} onChange={handleChange} className={inputClass} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ الغرامة (ر.س)</label>
                <input type="number" name="fine_amount" value={formData.fine_amount} onChange={handleChange} className={inputClass} min="0" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">النقاط</label>
                <input type="number" name="points" value={formData.points} onChange={handleChange} className={inputClass} min="0" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">الموقع</label>
                <input type="text" name="location" value={formData.location} onChange={handleChange} className={inputClass} placeholder="موقع المخالفة" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">الوصف</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className={inputClass} rows="2" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات</label>
                <textarea name="notes" value={formData.notes} onChange={handleChange} className={inputClass} rows="2" />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button type="button" onClick={onClose} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">إلغاء</button>
              <button type="submit" disabled={loading} className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2 disabled:opacity-50">
                <FiSave /> {loading ? 'جاري الحفظ...' : 'حفظ'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ViolationModal;
