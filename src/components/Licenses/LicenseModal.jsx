import { useState, useEffect, useRef } from 'react';
import { FiX, FiCreditCard, FiUpload, FiFile, FiTrash2, FiDollarSign } from 'react-icons/fi';
import { toast } from 'react-toastify';
const LicenseModal = ({ isOpen, onClose, onSave, license, licenseCategory, drivers, vehicles }) => {
  const [formData, setFormData] = useState({
    category: licenseCategory || 'driver',
    driver_id: '',
    vehicle_id: '',
    license_number: '',
    license_type: 'استمارة',
    issue_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    issuing_authority: '',
    cost: '',
    document_url: '',
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [documentFile, setDocumentFile] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (license) {
      setFormData({
        category: license.license_category || 'driver',
        driver_id: license.driver_id || '',
        vehicle_id: license.vehicle_id || '',
        license_number: license.license_number || '',
        license_type: license.license_type || 'استمارة',
        issue_date: license.issue_date?.split('T')[0] || new Date().toISOString().split('T')[0],
        expiry_date: license.expiry_date?.split('T')[0] || '',
        issuing_authority: license.issuing_authority || '',
        cost: license.cost || '',
        document_url: license.document_url || '',
        notes: license.notes || ''
      });
    } else {
      setFormData({
        category: licenseCategory || 'driver',
        driver_id: '',
        vehicle_id: '',
        license_number: '',
        license_type: 'استمارة',
        issue_date: new Date().toISOString().split('T')[0],
        expiry_date: '',
        issuing_authority: '',
        cost: '',
        document_url: '',
        notes: ''
      });
    }
    setErrors({});
    setDocumentFile(null);
  }, [license, licenseCategory, isOpen]);


  const validate = () => {
    const newErrors = {};
    if (formData.category === 'driver') {
      if (!formData.driver_id) newErrors.driver_id = 'السائق مطلوب';
    } else {
      if (!formData.vehicle_id) newErrors.vehicle_id = 'المركبة مطلوبة';
    }
    if (!formData.license_number) newErrors.license_number = 'رقم الرخصة مطلوب';
    if (!formData.expiry_date) newErrors.expiry_date = 'تاريخ الانتهاء مطلوب';
    if (formData.issue_date && formData.expiry_date) {
      if (new Date(formData.expiry_date) <= new Date(formData.issue_date)) {
        newErrors.expiry_date = 'تاريخ الانتهاء يجب أن يكون بعد تاريخ الإصدار';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSave(formData);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('حجم الملف يجب أن يكون أقل من 5 ميجابايت');
        return;
      }
      setDocumentFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData(prev => ({ ...prev, document_url: e.target.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeDocument = () => {
    setDocumentFile(null);
    setFormData(prev => ({ ...prev, document_url: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!isOpen) return null;

  const licenseTypes = formData.category === 'driver'
    ? [{ value: 'قيادة', label: 'رخصة قيادة' }, { value: 'خاصة', label: 'خاصة' }, { value: 'عامة', label: 'عامة' }, { value: 'نقل ثقيل', label: 'نقل ثقيل' }]
    : [{ value: 'استمارة', label: 'استمارة' }, { value: 'فحص', label: 'فحص دوري' }, { value: 'ترخيص', label: 'ترخيص تشغيل' }];


  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="bg-white p-3 rounded-lg">
                <FiCreditCard className="text-purple-600 text-2xl" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {license ? 'تعديل الرخصة' : `إضافة ${formData.category === 'driver' ? 'رخصة قيادة' : 'رخصة مركبة'} جديدة`}
                </h2>
                <p className="text-purple-100 text-sm mt-1">
                  {license ? 'تحديث بيانات الرخصة' : 'أدخل بيانات الرخصة الجديدة'}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-white hover:bg-purple-800 p-2 rounded-lg transition-colors">
              <FiX size={24} />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Category Selection */}
          {!license && (
            <div className="flex gap-4 p-4 bg-gray-50 rounded-xl">
              <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-lg cursor-pointer border-2 transition-all ${formData.category === 'driver' ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-gray-300'
                }`}>
                <input type="radio" name="category" value="driver" checked={formData.category === 'driver'}
                  onChange={handleChange} className="hidden" />
                <span className={formData.category === 'driver' ? 'text-purple-700 font-medium' : 'text-gray-600'}>
                  رخصة قيادة
                </span>
              </label>
              <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-lg cursor-pointer border-2 transition-all ${formData.category === 'vehicle' ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-gray-300'
                }`}>
                <input type="radio" name="category" value="vehicle" checked={formData.category === 'vehicle'}
                  onChange={handleChange} className="hidden" />
                <span className={formData.category === 'vehicle' ? 'text-purple-700 font-medium' : 'text-gray-600'}>
                  رخصة مركبة
                </span>
              </label>
            </div>
          )}


          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Driver/Vehicle Selection */}
            {formData.category === 'driver' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">السائق *</label>
                <select name="driver_id" value={formData.driver_id} onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 ${errors.driver_id ? 'border-red-500' : 'border-gray-300'}`}>
                  <option value="">اختر السائق</option>
                  {drivers?.map(driver => (
                    <option key={driver.id} value={driver.id}>{driver.name}</option>
                  ))}
                </select>
                {errors.driver_id && <p className="text-red-500 text-sm mt-1">{errors.driver_id}</p>}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">المركبة *</label>
                <select name="vehicle_id" value={formData.vehicle_id} onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 ${errors.vehicle_id ? 'border-red-500' : 'border-gray-300'}`}>
                  <option value="">اختر المركبة</option>
                  {vehicles?.map(vehicle => (
                    <option key={vehicle.id} value={vehicle.id}>{vehicle.plate_number} - {vehicle.make} {vehicle.model}</option>
                  ))}
                </select>
                {errors.vehicle_id && <p className="text-red-500 text-sm mt-1">{errors.vehicle_id}</p>}
              </div>
            )}

            {/* License Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">رقم الرخصة *</label>
              <input type="text" name="license_number" value={formData.license_number} onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 ${errors.license_number ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="أدخل رقم الرخصة" />
              {errors.license_number && <p className="text-red-500 text-sm mt-1">{errors.license_number}</p>}
            </div>

            {/* License Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">نوع الرخصة</label>
              <select name="license_type" value={formData.license_type} onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                {licenseTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الإصدار</label>
              <input type="date" name="issue_date" value={formData.issue_date} onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500" />
            </div>

            {/* Expiry Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الانتهاء *</label>
              <input type="date" name="expiry_date" value={formData.expiry_date} onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 ${errors.expiry_date ? 'border-red-500' : 'border-gray-300'}`} />
              {errors.expiry_date && <p className="text-red-500 text-sm mt-1">{errors.expiry_date}</p>}
            </div>


            {/* Issuing Authority */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">جهة الإصدار</label>
              <input type="text" name="issuing_authority" value={formData.issuing_authority} onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="مثال: إدارة المرور" />
            </div>

            {/* Cost */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <FiDollarSign className="text-green-600" /> التكلفة
              </label>
              <input type="number" name="cost" value={formData.cost} onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                placeholder="0.00" min="0" step="0.01" />
            </div>
          </div>

          {/* Document Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiUpload className="text-purple-600" /> رفع المستند
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors">
              {formData.document_url ? (
                <div className="flex items-center justify-center gap-4">
                  <FiFile className="text-purple-600 text-3xl" />
                  <div>
                    <p className="text-sm text-gray-600">{documentFile?.name || 'مستند مرفق'}</p>
                    <button type="button" onClick={removeDocument}
                      className="text-red-500 text-sm hover:text-red-700 flex items-center gap-1 mt-1">
                      <FiTrash2 size={14} /> إزالة
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <FiUpload className="mx-auto text-gray-400 text-3xl mb-2" />
                  <p className="text-gray-500 text-sm">اسحب الملف هنا أو</p>
                  <label className="text-purple-600 cursor-pointer hover:text-purple-700">
                    اختر ملف
                    <input type="file" ref={fileInputRef} onChange={handleFileChange}
                      accept=".pdf,.jpg,.jpeg,.png" className="hidden" />
                  </label>
                  <p className="text-gray-400 text-xs mt-2">PDF, JPG, PNG (حد أقصى 5MB)</p>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات</label>
            <textarea name="notes" value={formData.notes} onChange={handleChange} rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 resize-none"
              placeholder="أي ملاحظات إضافية..." />
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4 border-t">
            <button type="submit"
              className="flex-1 bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition-colors font-medium">
              {license ? 'تحديث الرخصة' : 'إضافة الرخصة'}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-300 py-3 rounded-lg hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LicenseModal;
