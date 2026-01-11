import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiSave, FiCamera, FiMapPin, FiAlertTriangle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { createAccident, updateAccident, fetchAccidents } from '../../store/slices/accidentsSlice';

const AccidentModal = ({ isOpen, onClose, accident, drivers, vehicles }) => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    driver_id: '', vehicle_id: '', accident_date: '', accident_time: '',
    location: '', accident_type: 'collision', severity: 'minor',
    description: '', police_report_number: '', police_report_date: '',
    fault_percentage: 0, other_party_name: '', other_party_phone: '',
    other_party_vehicle: '', other_party_insurance: '',
    injuries: 'none', injuries_description: '', estimated_damage: 0, notes: ''
  });

  useEffect(() => {
    if (accident) {
      setFormData({
        driver_id: accident.driver_id || '',
        vehicle_id: accident.vehicle_id || '',
        accident_date: accident.accident_date || '',
        accident_time: accident.accident_time || '',
        location: accident.location || '',
        accident_type: accident.accident_type || 'collision',
        severity: accident.severity || 'minor',
        description: accident.description || '',
        police_report_number: accident.police_report_number || '',
        police_report_date: accident.police_report_date || '',
        fault_percentage: accident.fault_percentage || 0,
        other_party_name: accident.other_party_name || '',
        other_party_phone: accident.other_party_phone || '',
        other_party_vehicle: accident.other_party_vehicle || '',
        other_party_insurance: accident.other_party_insurance || '',
        injuries: accident.injuries || 'none',
        injuries_description: accident.injuries_description || '',
        estimated_damage: accident.estimated_damage || 0,
        notes: accident.notes || ''
      });
    } else {
      setFormData({
        driver_id: '', vehicle_id: '', 
        accident_date: new Date().toISOString().split('T')[0],
        accident_time: '', location: '', accident_type: 'collision',
        severity: 'minor', description: '', police_report_number: '',
        police_report_date: '', fault_percentage: 0, other_party_name: '',
        other_party_phone: '', other_party_vehicle: '', other_party_insurance: '',
        injuries: 'none', injuries_description: '', estimated_damage: 0, notes: ''
      });
    }
  }, [accident, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.accident_date) {
      toast.error('يرجى إدخال تاريخ الحادث');
      return;
    }

    setLoading(true);
    try {
      if (accident) {
        await dispatch(updateAccident({ id: accident.id, data: formData })).unwrap();
        toast.success('تم تحديث الحادث بنجاح');
      } else {
        await dispatch(createAccident(formData)).unwrap();
        toast.success('تم تسجيل الحادث بنجاح');
      }
      dispatch(fetchAccidents());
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
          className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-red-500 to-red-600 text-white">
            <div className="flex items-center gap-3">
              <FiAlertTriangle className="w-6 h-6" />
              <h2 className="text-xl font-bold">
                {accident ? 'تعديل الحادث' : 'تسجيل حادث جديد'}
              </h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
              <FiX className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* معلومات أساسية */}
              <div className="lg:col-span-3">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                  المعلومات الأساسية
                </h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">السائق</label>
                <select name="driver_id" value={formData.driver_id} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                  <option value="">اختر السائق</option>
                  {drivers?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المركبة</label>
                <select name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                  <option value="">اختر المركبة</option>
                  {vehicles?.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} - {v.plate_number}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ الحادث *</label>
                <input type="date" name="accident_date" value={formData.accident_date} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" required />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">وقت الحادث</label>
                <input type="time" name="accident_time" value={formData.accident_time} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع الحادث</label>
                <select name="accident_type" value={formData.accident_type} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                  <option value="collision">تصادم</option>
                  <option value="rollover">انقلاب</option>
                  <option value="hit_and_run">صدم وهروب</option>
                  <option value="pedestrian">دهس</option>
                  <option value="fire">حريق</option>
                  <option value="theft">سرقة</option>
                  <option value="vandalism">تخريب</option>
                  <option value="natural">كوارث طبيعية</option>
                  <option value="other">أخرى</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">درجة الخطورة</label>
                <select name="severity" value={formData.severity} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                  <option value="minor">بسيط</option>
                  <option value="moderate">متوسط</option>
                  <option value="major">خطير</option>
                  <option value="fatal">قاتل</option>
                </select>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">الموقع</label>
                <input type="text" name="location" value={formData.location} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" placeholder="عنوان موقع الحادث" />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">وصف الحادث</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" rows="3" placeholder="وصف تفصيلي للحادث..." />
              </div>

              {/* التقرير المروري */}
              <div className="lg:col-span-3">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b mt-4">
                  التقرير المروري
                </h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم التقرير</label>
                <input type="text" name="police_report_number" value={formData.police_report_number} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ التقرير</label>
                <input type="date" name="police_report_date" value={formData.police_report_date} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نسبة الخطأ %</label>
                <input type="number" name="fault_percentage" value={formData.fault_percentage} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" min="0" max="100" />
              </div>

              {/* الطرف الآخر */}
              <div className="lg:col-span-3">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b mt-4">
                  معلومات الطرف الآخر
                </h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم الطرف الآخر</label>
                <input type="text" name="other_party_name" value={formData.other_party_name} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم الهاتف</label>
                <input type="tel" name="other_party_phone" value={formData.other_party_phone} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مركبة الطرف الآخر</label>
                <input type="text" name="other_party_vehicle" value={formData.other_party_vehicle} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">شركة التأمين</label>
                <input type="text" name="other_party_insurance" value={formData.other_party_insurance} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" />
              </div>

              {/* الإصابات والأضرار */}
              <div className="lg:col-span-3">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b mt-4">
                  الإصابات والأضرار
                </h3>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الإصابات</label>
                <select name="injuries" value={formData.injuries} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent">
                  <option value="none">لا توجد</option>
                  <option value="minor">بسيطة</option>
                  <option value="moderate">متوسطة</option>
                  <option value="severe">خطيرة</option>
                  <option value="fatal">وفاة</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الأضرار المقدرة (ر.س)</label>
                <input type="number" name="estimated_damage" value={formData.estimated_damage} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" min="0" />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">وصف الإصابات</label>
                <textarea name="injuries_description" value={formData.injuries_description} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" rows="2" />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات</label>
                <textarea name="notes" value={formData.notes} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent" rows="2" />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button type="button" onClick={onClose} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">إلغاء</button>
              <button type="submit" disabled={loading} className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 disabled:opacity-50">
                <FiSave /> {loading ? 'جاري الحفظ...' : 'حفظ'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AccidentModal;