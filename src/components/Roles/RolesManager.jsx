import { useState, useEffect } from 'react';
import { FiShield, FiPlus, FiEdit2, FiTrash2, FiCheck, FiX } from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';

const defaultPermissions = [
  { id: 'dashboard', label: 'لوحة التحكم', category: 'عام' },
  { id: 'drivers', label: 'السائقين', category: 'إدارة' },
  { id: 'vehicles', label: 'المركبات', category: 'إدارة' },
  { id: 'payments', label: 'المدفوعات', category: 'مالية' },
  { id: 'debts', label: 'الديون', category: 'مالية' },
  { id: 'expenses', label: 'المصروفات', category: 'مالية' },
  { id: 'maintenance', label: 'الصيانة', category: 'عمليات' },
  { id: 'insurance', label: 'التأمين', category: 'عمليات' },
  { id: 'licenses', label: 'الرخص', category: 'عمليات' },
  { id: 'reports', label: 'التقارير', category: 'تقارير' },
  { id: 'settings', label: 'الإعدادات', category: 'نظام' },
  { id: 'users', label: 'المستخدمين', category: 'نظام' },
];

const RolesManager = () => {
  const [roles, setRoles] = useState([
    { id: 1, name: 'مدير', description: 'صلاحيات كاملة', permissions: defaultPermissions.map(p => p.id), isSystem: true },
    { id: 2, name: 'محاسب', description: 'صلاحيات مالية', permissions: ['dashboard', 'payments', 'debts', 'expenses', 'reports'], isSystem: false },
    { id: 3, name: 'مشاهد', description: 'عرض فقط', permissions: ['dashboard'], isSystem: false },
  ]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', description: '', permissions: [] });

  const handleAddRole = () => {
    setSelectedRole(null);
    setEditForm({ name: '', description: '', permissions: [] });
    setIsEditing(true);
  };

  const handleEditRole = (role) => {
    setSelectedRole(role);
    setEditForm({ name: role.name, description: role.description, permissions: [...role.permissions] });
    setIsEditing(true);
  };

  const handleDeleteRole = (role) => {
    if (role.isSystem) {
      toast.error('لا يمكن حذف الأدوار الأساسية');
      return;
    }
    if (confirm('هل أنت متأكد من حذف هذا الدور؟')) {
      setRoles(prev => prev.filter(r => r.id !== role.id));
      toast.success('تم حذف الدور بنجاح');
    }
  };

  const handleSave = () => {
    if (!editForm.name.trim()) {
      toast.error('يرجى إدخال اسم الدور');
      return;
    }

    if (selectedRole) {
      setRoles(prev => prev.map(r => r.id === selectedRole.id ? { ...r, ...editForm } : r));
      toast.success('تم تحديث الدور بنجاح');
    } else {
      const newRole = { id: Date.now(), ...editForm, isSystem: false };
      setRoles(prev => [...prev, newRole]);
      toast.success('تم إضافة الدور بنجاح');
    }
    setIsEditing(false);
  };

  const togglePermission = (permId) => {
    setEditForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permId)
        ? prev.permissions.filter(p => p !== permId)
        : [...prev.permissions, permId]
    }));
  };

  const groupedPermissions = defaultPermissions.reduce((acc, perm) => {
    if (!acc[perm.category]) acc[perm.category] = [];
    acc[perm.category].push(perm);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <FiShield className="text-primary-600" />
          الأدوار والصلاحيات
        </h2>
        <button
          onClick={handleAddRole}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <FiPlus /> إضافة دور
        </button>
      </div>

      {isEditing ? (
        <div className="bg-gray-50 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم الدور</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="مثال: محاسب"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
              <input
                type="text"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="وصف مختصر للدور"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">الصلاحيات</label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Object.entries(groupedPermissions).map(([category, perms]) => (
                <div key={category} className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="font-semibold text-gray-800 mb-3">{category}</h4>
                  <div className="space-y-2">
                    {perms.map(perm => (
                      <label key={perm.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.permissions.includes(perm.id)}
                          onChange={() => togglePermission(perm.id)}
                          className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-gray-700">{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <FiCheck /> حفظ
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="flex items-center gap-2 px-6 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <FiX /> إلغاء
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map(role => (
            <div key={role.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <FiShield className={role.isSystem ? 'text-amber-500' : 'text-primary-600'} />
                    {role.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">{role.description}</p>
                </div>
                {!role.isSystem && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEditRole(role)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {role.permissions.slice(0, 4).map(p => (
                  <span key={p} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                    {defaultPermissions.find(dp => dp.id === p)?.label || p}
                  </span>
                ))}
                {role.permissions.length > 4 && (
                  <span className="px-2 py-1 bg-primary-100 text-primary-600 text-xs rounded">
                    +{role.permissions.length - 4}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RolesManager;
