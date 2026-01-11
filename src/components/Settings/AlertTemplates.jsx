import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiMail, FiMessageSquare, FiEdit2, FiTrash2, FiSave, 
  FiPlus, FiEye, FiCopy, FiCheck, FiX, FiCode
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const AlertTemplates = () => {
  const [templates, setTemplates] = useState([
    {
      id: 1,
      name: 'قالب انتهاء التأمين',
      type: 'email',
      subject: 'تنبيه: انتهاء تأمين المركبة {vehicle_plate}',
      body: `مرحباً {recipient_name}،

نود إعلامكم بأن تأمين المركبة رقم {vehicle_plate} سينتهي بتاريخ {expiry_date}.

تفاصيل المركبة:
- رقم اللوحة: {vehicle_plate}
- الماركة: {vehicle_brand}
- الموديل: {vehicle_model}
- شركة التأمين: {insurance_company}

يرجى اتخاذ الإجراءات اللازمة لتجديد التأمين.

مع تحيات،
{company_name}`,
      variables: ['recipient_name', 'vehicle_plate', 'vehicle_brand', 'vehicle_model', 'expiry_date', 'insurance_company', 'company_name'],
      isDefault: true
    },
    {
      id: 2,
      name: 'قالب انتهاء الرخصة',
      type: 'email',
      subject: 'تنبيه: انتهاء رخصة المركبة {vehicle_plate}',
      body: `مرحباً {recipient_name}،

نود إعلامكم بأن رخصة المركبة رقم {vehicle_plate} ستنتهي بتاريخ {expiry_date}.

يرجى تجديد الرخصة قبل تاريخ الانتهاء.

مع تحيات،
{company_name}`,
      variables: ['recipient_name', 'vehicle_plate', 'expiry_date', 'company_name'],
      isDefault: true
    },
    {
      id: 3,
      name: 'قالب SMS عام',
      type: 'sms',
      subject: '',
      body: 'تنبيه من {company_name}: {alert_message}. للتفاصيل: {link}',
      variables: ['company_name', 'alert_message', 'link'],
      isDefault: true
    }
  ]);

  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    type: 'email',
    subject: '',
    body: '',
    variables: []
  });

  const availableVariables = [
    { key: 'recipient_name', label: 'اسم المستلم' },
    { key: 'vehicle_plate', label: 'رقم اللوحة' },
    { key: 'vehicle_brand', label: 'ماركة المركبة' },
    { key: 'vehicle_model', label: 'موديل المركبة' },
    { key: 'driver_name', label: 'اسم السائق' },
    { key: 'expiry_date', label: 'تاريخ الانتهاء' },
    { key: 'days_remaining', label: 'الأيام المتبقية' },
    { key: 'insurance_company', label: 'شركة التأمين' },
    { key: 'company_name', label: 'اسم الشركة' },
    { key: 'alert_message', label: 'رسالة التنبيه' },
    { key: 'link', label: 'رابط' },
    { key: 'amount', label: 'المبلغ' },
    { key: 'due_date', label: 'تاريخ الاستحقاق' }
  ];

  const insertVariable = (variable) => {
    const textarea = document.getElementById('template-body');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = newTemplate.body;
      const newText = text.substring(0, start) + `{${variable}}` + text.substring(end);
      setNewTemplate(prev => ({ ...prev, body: newText }));
    }
  };

  const handleSave = () => {
    if (!newTemplate.name || !newTemplate.body) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    // استخراج المتغيرات من النص
    const vars = newTemplate.body.match(/\{([^}]+)\}/g)?.map(v => v.slice(1, -1)) || [];

    if (editingTemplate) {
      setTemplates(prev => prev.map(t => 
        t.id === editingTemplate.id 
          ? { ...newTemplate, id: editingTemplate.id, variables: vars }
          : t
      ));
      toast.success('تم تحديث القالب');
    } else {
      setTemplates(prev => [...prev, { ...newTemplate, id: Date.now(), variables: vars }]);
      toast.success('تم إضافة القالب');
    }

    setShowModal(false);
    setEditingTemplate(null);
    resetForm();
  };

  const resetForm = () => {
    setNewTemplate({
      name: '',
      type: 'email',
      subject: '',
      body: '',
      variables: []
    });
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setNewTemplate(template);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    const template = templates.find(t => t.id === id);
    if (template?.isDefault) {
      toast.error('لا يمكن حذف القوالب الافتراضية');
      return;
    }
    if (confirm('هل أنت متأكد من حذف هذا القالب؟')) {
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success('تم حذف القالب');
    }
  };

  const handleDuplicate = (template) => {
    const newT = {
      ...template,
      id: Date.now(),
      name: `${template.name} (نسخة)`,
      isDefault: false
    };
    setTemplates(prev => [...prev, newT]);
    toast.success('تم نسخ القالب');
  };

  const getPreviewContent = () => {
    let content = newTemplate.body;
    const sampleData = {
      recipient_name: 'أحمد محمد',
      vehicle_plate: 'أ ب ج 1234',
      vehicle_brand: 'تويوتا',
      vehicle_model: 'كامري 2023',
      driver_name: 'خالد علي',
      expiry_date: '2024-03-15',
      days_remaining: '7',
      insurance_company: 'التعاونية',
      company_name: 'ذوق الخيال',
      alert_message: 'تنبيه هام',
      link: 'https://example.com',
      amount: '5,000 ريال',
      due_date: '2024-03-01'
    };

    Object.entries(sampleData).forEach(([key, value]) => {
      content = content.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    });

    return content;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">قوالب الرسائل</h3>
          <p className="text-sm text-gray-500">إدارة قوالب رسائل التنبيهات</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingTemplate(null);
            setShowModal(true);
          }}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
        >
          <FiPlus /> قالب جديد
        </button>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map(template => (
          <motion.div
            key={template.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl border p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  template.type === 'email' ? 'bg-green-100' : 'bg-purple-100'
                }`}>
                  {template.type === 'email' ? (
                    <FiMail className="w-5 h-5 text-green-600" />
                  ) : (
                    <FiMessageSquare className="w-5 h-5 text-purple-600" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-gray-800">{template.name}</h4>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    template.type === 'email' 
                      ? 'bg-green-100 text-green-600' 
                      : 'bg-purple-100 text-purple-600'
                  }`}>
                    {template.type === 'email' ? 'بريد إلكتروني' : 'SMS'}
                  </span>
                </div>
              </div>
              {template.isDefault && (
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded-full">
                  افتراضي
                </span>
              )}
            </div>

            {template.subject && (
              <p className="text-sm text-gray-600 mb-2 font-medium">{template.subject}</p>
            )}
            
            <p className="text-sm text-gray-500 line-clamp-3 mb-3">
              {template.body.substring(0, 150)}...
            </p>

            <div className="flex flex-wrap gap-1 mb-4">
              {template.variables.slice(0, 4).map(v => (
                <span key={v} className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">
                  {`{${v}}`}
                </span>
              ))}
              {template.variables.length > 4 && (
                <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">
                  +{template.variables.length - 4}
                </span>
              )}
            </div>

            <div className="flex gap-2 pt-3 border-t">
              <button
                onClick={() => handleEdit(template)}
                className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center gap-1"
              >
                <FiEdit2 className="w-4 h-4" /> تعديل
              </button>
              <button
                onClick={() => handleDuplicate(template)}
                className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                title="نسخ"
              >
                <FiCopy className="w-4 h-4" />
              </button>
              {!template.isDefault && (
                <button
                  onClick={() => handleDelete(template.id)}
                  className="px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  title="حذف"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b sticky top-0 bg-white flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingTemplate ? 'تعديل القالب' : 'إضافة قالب جديد'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewMode(!previewMode)}
                    className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1 ${
                      previewMode ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    <FiEye className="w-4 h-4" />
                    {previewMode ? 'تحرير' : 'معاينة'}
                  </button>
                </div>
              </div>
              
              <div className="p-6 space-y-6">
                {!previewMode ? (
                  <>
                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">اسم القالب *</label>
                        <input
                          type="text"
                          value={newTemplate.name}
                          onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                          placeholder="مثال: قالب تنبيه التأمين"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">نوع القالب</label>
                        <select
                          value={newTemplate.type}
                          onChange={(e) => setNewTemplate(prev => ({ ...prev, type: e.target.value }))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="email">بريد إلكتروني</option>
                          <option value="sms">SMS</option>
                          <option value="whatsapp">واتساب</option>
                        </select>
                      </div>
                    </div>

                    {newTemplate.type === 'email' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">عنوان الرسالة</label>
                        <input
                          type="text"
                          value={newTemplate.subject}
                          onChange={(e) => setNewTemplate(prev => ({ ...prev, subject: e.target.value }))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                          placeholder="عنوان البريد الإلكتروني"
                        />
                      </div>
                    )}

                    {/* Variables */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiCode className="inline ml-1" />
                        المتغيرات المتاحة (اضغط للإدراج)
                      </label>
                      <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg">
                        {availableVariables.map(v => (
                          <button
                            key={v.key}
                            onClick={() => insertVariable(v.key)}
                            className="px-3 py-1.5 bg-white border rounded-lg text-sm hover:bg-orange-50 hover:border-orange-300 transition-colors"
                            title={v.label}
                          >
                            {`{${v.key}}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Body */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">محتوى الرسالة *</label>
                      <textarea
                        id="template-body"
                        value={newTemplate.body}
                        onChange={(e) => setNewTemplate(prev => ({ ...prev, body: e.target.value }))}
                        className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 font-mono text-sm"
                        rows={10}
                        placeholder="اكتب محتوى الرسالة هنا..."
                        dir="rtl"
                      />
                    </div>
                  </>
                ) : (
                  /* Preview Mode */
                  <div className="space-y-4">
                    <div className="bg-gray-100 rounded-lg p-4">
                      <h4 className="font-medium text-gray-700 mb-2">معاينة الرسالة</h4>
                      {newTemplate.type === 'email' && newTemplate.subject && (
                        <div className="mb-4 pb-4 border-b">
                          <span className="text-sm text-gray-500">العنوان:</span>
                          <p className="font-medium">{newTemplate.subject.replace(/\{([^}]+)\}/g, (_, key) => {
                            const sampleData = { vehicle_plate: 'أ ب ج 1234' };
                            return sampleData[key] || `[${key}]`;
                          })}</p>
                        </div>
                      )}
                      <div className="bg-white rounded-lg p-4 whitespace-pre-wrap">
                        {getPreviewContent()}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end sticky bottom-0 bg-white">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingTemplate(null);
                    setPreviewMode(false);
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ القالب
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlertTemplates;