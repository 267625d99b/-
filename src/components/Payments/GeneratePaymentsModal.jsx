import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiCalendar, FiDollarSign, FiUsers, FiRepeat, FiCheck, FiLoader } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { fetchDrivers } from '../../store/slices/driversSlice';
import { generatePayments, fetchPayments } from '../../store/slices/paymentsSlice';

const GeneratePaymentsModal = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const { drivers } = useSelector(state => state.drivers);
  const [loading, setLoading] = useState(false);
  const [selectedDrivers, setSelectedDrivers] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [formData, setFormData] = useState({
    plan: 'monthly',
    amount: '',
    start_date: new Date().toISOString().split('T')[0],
    count: 1,
    notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchDrivers());
    }
  }, [isOpen, dispatch]);

  const activeDrivers = drivers.filter(d => d.status === 'active');
  
  const filteredDrivers = activeDrivers.filter(d => 
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.phone?.includes(searchQuery)
  );

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedDrivers([]);
    } else {
      setSelectedDrivers(filteredDrivers.map(d => d.id));
    }
    setSelectAll(!selectAll);
  };

  const handleSelectDriver = (driverId) => {
    if (selectedDrivers.includes(driverId)) {
      setSelectedDrivers(selectedDrivers.filter(id => id !== driverId));
    } else {
      setSelectedDrivers([...selectedDrivers, driverId]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedDrivers.length === 0) {
      toast.error('الرجاء اختيار سائق واحد على الأقل');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('الرجاء إدخال مبلغ صحيح');
      return;
    }

    setLoading(true);
    try {
      const result = await dispatch(generatePayments({
        driver_ids: selectedDrivers,
        ...formData,
        amount: parseFloat(formData.amount),
        count: parseInt(formData.count)
      })).unwrap();
      
      toast.success(result.message || `تم إنشاء ${result.created} دفعة بنجاح`);
      dispatch(fetchPayments());
      onClose();
      
      // إعادة تعيين النموذج
      setSelectedDrivers([]);
      setFormData({
        plan: 'monthly',
        amount: '',
        start_date: new Date().toISOString().split('T')[0],
        count: 1,
        notes: ''
      });
    } catch (error) {
      toast.error(error.message || 'حدث خطأ أثناء إنشاء الدفعات');
    } finally {
      setLoading(false);
    }
  };

  const getPlanLabel = (plan) => {
    const labels = {
      daily: 'يومي',
      weekly: 'أسبوعي',
      monthly: 'شهري',
      yearly: 'سنوي'
    };
    return labels[plan] || plan;
  };

  // حساب المعاينة
  const previewTotal = selectedDrivers.length * parseInt(formData.count || 0) * parseFloat(formData.amount || 0);
  const previewCount = selectedDrivers.length * parseInt(formData.count || 0);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FiRepeat className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">توليد دفعات تلقائية</h2>
                  <p className="text-blue-100 text-sm">إنشاء دفعات متعددة للسائقين</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <FiX className="w-6 h-6" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* إعدادات الدفعات */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-800 border-b pb-2">إعدادات الدفعات</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">خطة الدفع</label>
                  <select
                    value={formData.plan}
                    onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                    className="input-field"
                  >
                    <option value="daily">يومي</option>
                    <option value="weekly">أسبوعي</option>
                    <option value="monthly">شهري</option>
                    <option value="yearly">سنوي</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المبلغ (ر.س)</label>
                  <div className="relative">
                    <FiDollarSign className="absolute right-3 top-3 text-gray-400" />
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="input-field pr-10"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ البداية</label>
                  <div className="relative">
                    <FiCalendar className="absolute right-3 top-3 text-gray-400" />
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      className="input-field pr-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">عدد الدفعات لكل سائق</label>
                  <input
                    type="number"
                    value={formData.count}
                    onChange={(e) => setFormData({ ...formData, count: e.target.value })}
                    className="input-field"
                    min="1"
                    max="365"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات (اختياري)</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="input-field"
                    rows="2"
                    placeholder="ملاحظات إضافية..."
                  />
                </div>

                {/* معاينة */}
                {selectedDrivers.length > 0 && formData.amount && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-bold text-blue-800 mb-2">معاينة</h4>
                    <div className="space-y-1 text-sm text-blue-700">
                      <p>عدد السائقين: {selectedDrivers.length}</p>
                      <p>عدد الدفعات لكل سائق: {formData.count}</p>
                      <p>إجمالي الدفعات: {previewCount}</p>
                      <p className="font-bold text-lg">الإجمالي: {previewTotal.toLocaleString()} ر.س</p>
                    </div>
                  </div>
                )}
              </div>

              {/* اختيار السائقين */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-bold text-gray-800">اختيار السائقين</h3>
                  <span className="text-sm text-gray-500">
                    {selectedDrivers.length} من {activeDrivers.length}
                  </span>
                </div>

                <div className="relative">
                  <FiUsers className="absolute right-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-field pr-10"
                    placeholder="بحث عن سائق..."
                  />
                </div>

                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <input
                    type="checkbox"
                    id="selectAll"
                    checked={selectAll}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600"
                  />
                  <label htmlFor="selectAll" className="text-sm font-medium text-gray-700 cursor-pointer">
                    تحديد الكل ({filteredDrivers.length})
                  </label>
                </div>

                <div className="max-h-64 overflow-y-auto border rounded-lg divide-y">
                  {filteredDrivers.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                      لا يوجد سائقين نشطين
                    </div>
                  ) : (
                    filteredDrivers.map(driver => (
                      <label
                        key={driver.id}
                        className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                          selectedDrivers.includes(driver.id) ? 'bg-blue-50' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDrivers.includes(driver.id)}
                          onChange={() => handleSelectDriver(driver.id)}
                          className="rounded border-gray-300 text-blue-600"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-gray-800">{driver.name}</p>
                          <p className="text-xs text-gray-500">{driver.phone}</p>
                        </div>
                        {selectedDrivers.includes(driver.id) && (
                          <FiCheck className="text-blue-600" />
                        )}
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* أزرار الإجراءات */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={loading || selectedDrivers.length === 0}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <FiLoader className="animate-spin" />
                    جاري الإنشاء...
                  </>
                ) : (
                  <>
                    <FiRepeat />
                    إنشاء {previewCount} دفعة
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GeneratePaymentsModal;
