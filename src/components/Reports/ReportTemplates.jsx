/**
 * Report Templates - قوالب التقارير
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiFileText, FiPlus, FiEdit, FiTrash2, FiCopy, FiStar,
  FiUsers, FiTruck, FiDollarSign, FiTool, FiShield, FiClipboard,
  FiX, FiCheck, FiSave, FiEye
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { reportsAPI } from '../../services/api';

// أيقونات أنواع التقارير
const reportIcons = {
  drivers: FiUsers,
  vehicles: FiTruck,
  payments: FiDollarSign,
  debts: FiDollarSign,
  ownership: FiStar,
  maintenance: FiTool,
  insurance: FiShield,
  licenses: FiClipboard,
  expenses: FiDollarSign,
  summary: FiFileText
};

// ألوان أنواع التقارير
const reportColors = {
  drivers: 'from-blue-500 to-blue-600',
  vehicles: 'from-green-500 to-green-600',
  payments: 'from-purple-500 to-purple-600',
  debts: 'from-orange-500 to-orange-600',
  ownership: 'from-indigo-500 to-indigo-600',
  maintenance: 'from-yellow-500 to-yellow-600',
  insurance: 'from-cyan-500 to-cyan-600',
  licenses: 'from-pink-500 to-pink-600',
  expenses: 'from-red-500 to-red-600',
  summary: 'from-gray-600 to-gray-700'
};

// أسماء أنواع التقارير
const reportNames = {
  drivers: 'السائقين',
  vehicles: 'المركبات',
  payments: 'المدفوعات',
  debts: 'الديون',
  ownership: 'التمليك',
  maintenance: 'الصيانة',
  insurance: 'التأمين',
  licenses: 'الرخص',
  expenses: 'المصروفات',
  summary: 'شامل'
};

// القوالب الافتراضية
const defaultTemplates = [
  {
    id: 'default-1',
    name: 'تقرير السائقين النشطين',
    description: 'قائمة بجميع السائقين النشطين مع بياناتهم الأساسية',
    report_type: 'drivers',
    filters: { status: 'active' },
    columns: ['name', 'phone', 'license_number', 'vehicle_plate', 'status'],
    is_default: true
  },
  {
    id: 'default-2',
    name: 'تقرير المدفوعات المتأخرة',
    description: 'المدفوعات التي تجاوزت تاريخ الاستحقاق',
    report_type: 'payments',
    filters: { status: 'overdue' },
    columns: ['driver_name', 'amount', 'due_date', 'status'],
    is_default: true
  },
  {
    id: 'default-3',
    name: 'تقرير التأمينات المنتهية قريباً',
    description: 'التأمينات التي ستنتهي خلال 30 يوم',
    report_type: 'insurance',
    filters: { status: 'expiring' },
    columns: ['vehicle_plate', 'company', 'expiry_date', 'amount'],
    is_default: true
  },
  {
    id: 'default-4',
    name: 'تقرير الصيانة الشهري',
    description: 'جميع عمليات الصيانة خلال الشهر الحالي',
    report_type: 'maintenance',
    filters: { period: 'month' },
    columns: ['vehicle_plate', 'type', 'cost', 'maintenance_date', 'status'],
    is_default: true
  }
];

const ReportTemplates = ({ onSelectTemplate, onClose }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  // جلب القوالب
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await reportsAPI.getTemplates();
      setTemplates([...defaultTemplates, ...(response.data || [])]);
    } catch (error) {
      console.error('خطأ في جلب القوالب:', error);
      setTemplates(defaultTemplates);
    } finally {
      setLoading(false);
    }
  };

  // حذف قالب
  const handleDelete = async (template) => {
    if (template.is_default) {
      toast.error('لا يمكن حذف القوالب الافتراضية');
      return;
    }
    
    if (!confirm('هل أنت متأكد من حذف هذا القالب؟')) return;
    
    try {
      await reportsAPI.deleteTemplate(template.id);
      toast.success('تم حذف القالب');
      fetchTemplates();
    } catch (error) {
      toast.error('خطأ في حذف القالب');
    }
  };

  // نسخ قالب
  const handleDuplicate = async (template) => {
    try {
      await reportsAPI.createTemplate({
        ...template,
        name: `نسخة من ${template.name}`,
        is_default: false
      });
      toast.success('تم نسخ القالب');
      fetchTemplates();
    } catch (error) {
      toast.error('خطأ في نسخ القالب');
    }
  };

  // تصفية القوالب
  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.name.includes(searchQuery) || t.description?.includes(searchQuery);
    const matchesType = filterType === 'all' || t.report_type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-xl">
              <FiFileText className="text-indigo-600 text-xl" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800">قوالب التقارير</h2>
              <p className="text-sm text-gray-500">{templates.length} قالب متاح</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <FiPlus className="w-4 h-4" />
              قالب جديد
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-6 py-3 border-b bg-gray-50 flex items-center gap-4">
          <input
            type="text"
            placeholder="بحث في القوالب..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2 border rounded-lg text-sm"
          />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border rounded-lg text-sm"
          >
            <option value="all">جميع الأنواع</option>
            {Object.entries(reportNames).map(([key, name]) => (
              <option key={key} value={key}>{name}</option>
            ))}
          </select>
        </div>

        {/* Templates Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FiFileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>لا توجد قوالب مطابقة</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {filteredTemplates.map((template) => {
                const Icon = reportIcons[template.report_type] || FiFileText;
                const color = reportColors[template.report_type] || 'from-gray-500 to-gray-600';
                
                return (
                  <motion.div
                    key={template.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="group relative bg-white border rounded-xl p-4 hover:shadow-lg transition-all cursor-pointer"
                    onClick={() => onSelectTemplate(template)}
                  >
                    {/* Badge */}
                    {template.is_default && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs rounded-full">
                        افتراضي
                      </span>
                    )}

                    {/* Icon & Type */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`p-2 rounded-lg bg-gradient-to-br ${color} text-white`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 group-hover:text-indigo-600 transition-colors">
                          {template.name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {reportNames[template.report_type]}
                        </p>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {template.description || 'بدون وصف'}
                    </p>

                    {/* Filters Preview */}
                    {template.filters && Object.keys(template.filters).length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {Object.entries(template.filters).slice(0, 3).map(([key, value]) => (
                          <span key={key} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                            {key}: {value}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-3 border-t">
                      <button
                        onClick={(e) => { e.stopPropagation(); onSelectTemplate(template); }}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700"
                      >
                        <FiEye className="w-4 h-4" />
                        استخدام
                      </button>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDuplicate(template); }}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"
                          title="نسخ"
                        >
                          <FiCopy className="w-4 h-4" />
                        </button>
                        {!template.is_default && (
                          <>
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingTemplate(template); setShowCreateModal(true); }}
                              className="p-1.5 hover:bg-blue-100 rounded-lg text-blue-500"
                              title="تعديل"
                            >
                              <FiEdit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(template); }}
                              className="p-1.5 hover:bg-red-100 rounded-lg text-red-500"
                              title="حذف"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Create/Edit Modal */}
        <AnimatePresence>
          {showCreateModal && (
            <TemplateFormModal
              template={editingTemplate}
              onClose={() => { setShowCreateModal(false); setEditingTemplate(null); }}
              onSave={() => { fetchTemplates(); setShowCreateModal(false); setEditingTemplate(null); }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

// نموذج إنشاء/تعديل القالب
const TemplateFormModal = ({ template, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: template?.name || '',
    description: template?.description || '',
    report_type: template?.report_type || 'drivers',
    filters: template?.filters || {},
    columns: template?.columns || [],
    is_public: template?.is_public || false
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('يرجى إدخال اسم القالب');
      return;
    }

    setLoading(true);
    try {
      if (template?.id && !template.is_default) {
        await reportsAPI.updateTemplate(template.id, form);
        toast.success('تم تحديث القالب');
      } else {
        await reportsAPI.createTemplate(form);
        toast.success('تم إنشاء القالب');
      }
      onSave();
    } catch (error) {
      toast.error('خطأ في حفظ القالب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white rounded-xl shadow-xl w-full max-w-lg"
      >
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-bold">
            {template ? 'تعديل القالب' : 'قالب جديد'}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">اسم القالب *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="مثال: تقرير السائقين الشهري"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الوصف</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg resize-none"
              rows={2}
              placeholder="وصف مختصر للقالب..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع التقرير</label>
            <select
              value={form.report_type}
              onChange={(e) => setForm({ ...form, report_type: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            >
              {Object.entries(reportNames).map(([key, name]) => (
                <option key={key} value={key}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_public}
                onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm text-gray-700">مشاركة مع جميع المستخدمين</span>
            </label>
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <>
                  <FiSave className="w-4 h-4" />
                  حفظ
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default ReportTemplates;
