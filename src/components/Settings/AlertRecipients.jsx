import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiUsers, FiUser, FiMail, FiPhone, FiPlus, FiEdit2, 
  FiTrash2, FiSave, FiCheck, FiX, FiStar, FiUserPlus
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const AlertRecipients = () => {
  const [recipients, setRecipients] = useState([
    {
      id: 1,
      name: 'أحمد محمد',
      email: 'ahmed@company.com',
      phone: '+966501234567',
      role: 'admin',
      alertTypes: ['insurance', 'license', 'payment'],
      channels: ['email', 'sms'],
      isVIP: true,
      enabled: true
    },
    {
      id: 2,
      name: 'خالد علي',
      email: 'khaled@company.com',
      phone: '+966507654321',
      role: 'manager',
      alertTypes: ['maintenance', 'contract'],
      channels: ['email', 'system'],
      isVIP: false,
      enabled: true
    }
  ]);

  const [groups, setGroups] = useState([
    { id: 1, name: 'الإدارة', members: [1], alertTypes: ['all'] },
    { id: 2, name: 'المحاسبة', members: [2], alertTypes: ['payment'] }
  ]);

  const [showModal, setShowModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingRecipient, setEditingRecipient] = useState(null);
  const [editingGroup, setEditingGroup] = useState(null);
  const [activeTab, setActiveTab] = useState('recipients');

  const [newRecipient, setNewRecipient] = useState({
    name: '', email: '', phone: '', role: 'user',
    alertTypes: [], channels: ['system'], isVIP: false, enabled: true
  });

  const [newGroup, setNewGroup] = useState({
    name: '', members: [], alertTypes: []
  });

  const roles = [
    { id: 'admin', name: 'مدير النظام' },
    { id: 'manager', name: 'مدير' },
    { id: 'accountant', name: 'محاسب' },
    { id: 'user', name: 'مستخدم' }
  ];

  const alertTypes = [
    { id: 'insurance', name: 'التأمين' },
    { id: 'license', name: 'الرخص' },
    { id: 'contract', name: 'العقود' },
    { id: 'maintenance', name: 'الصيانة' },
    { id: 'payment', name: 'المدفوعات' }
  ];

  const channelOptions = [
    { id: 'system', name: 'النظام' },
    { id: 'email', name: 'البريد' },
    { id: 'sms', name: 'SMS' },
    { id: 'whatsapp', name: 'واتساب' }
  ];

  const handleSaveRecipient = () => {
    if (!newRecipient.name || !newRecipient.email) {
      toast.error('يرجى ملء الحقول المطلوبة');
      return;
    }

    if (editingRecipient) {
      setRecipients(prev => prev.map(r => 
        r.id === editingRecipient.id ? { ...newRecipient, id: editingRecipient.id } : r
      ));
      toast.success('تم تحديث المستلم');
    } else {
      setRecipients(prev => [...prev, { ...newRecipient, id: Date.now() }]);
      toast.success('تم إضافة المستلم');
    }

    setShowModal(false);
    setEditingRecipient(null);
    resetRecipientForm();
  };

  const resetRecipientForm = () => {
    setNewRecipient({
      name: '', email: '', phone: '', role: 'user',
      alertTypes: [], channels: ['system'], isVIP: false, enabled: true
    });
  };

  const handleEditRecipient = (recipient) => {
    setEditingRecipient(recipient);
    setNewRecipient(recipient);
    setShowModal(true);
  };

  const handleDeleteRecipient = (id) => {
    if (confirm('هل أنت متأكد من حذف هذا المستلم؟')) {
      setRecipients(prev => prev.filter(r => r.id !== id));
      setGroups(prev => prev.map(g => ({
        ...g,
        members: g.members.filter(m => m !== id)
      })));
      toast.success('تم حذف المستلم');
    }
  };

  const toggleRecipientEnabled = (id) => {
    setRecipients(prev => prev.map(r => 
      r.id === id ? { ...r, enabled: !r.enabled } : r
    ));
  };

  const handleSaveGroup = () => {
    if (!newGroup.name) {
      toast.error('يرجى إدخال اسم المجموعة');
      return;
    }

    if (editingGroup) {
      setGroups(prev => prev.map(g => 
        g.id === editingGroup.id ? { ...newGroup, id: editingGroup.id } : g
      ));
      toast.success('تم تحديث المجموعة');
    } else {
      setGroups(prev => [...prev, { ...newGroup, id: Date.now() }]);
      toast.success('تم إضافة المجموعة');
    }

    setShowGroupModal(false);
    setEditingGroup(null);
    setNewGroup({ name: '', members: [], alertTypes: [] });
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
        <button
          onClick={() => setActiveTab('recipients')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all ${
            activeTab === 'recipients' ? 'bg-white shadow-md text-orange-600 font-bold' : 'text-gray-600'
          }`}
        >
          <FiUser /> المستلمين
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all ${
            activeTab === 'groups' ? 'bg-white shadow-md text-orange-600 font-bold' : 'text-gray-600'
          }`}
        >
          <FiUsers /> المجموعات
        </button>
      </div>

      {/* Recipients Tab */}
      {activeTab === 'recipients' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">قائمة المستلمين</h3>
            <button
              onClick={() => { resetRecipientForm(); setEditingRecipient(null); setShowModal(true); }}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
            >
              <FiUserPlus /> إضافة مستلم
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recipients.map(recipient => (
              <div
                key={recipient.id}
                className={`bg-white rounded-xl border p-5 ${!recipient.enabled ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-lg">
                      {recipient.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800 flex items-center gap-2">
                        {recipient.name}
                        {recipient.isVIP && <FiStar className="w-4 h-4 text-yellow-500" />}
                      </h4>
                      <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {roles.find(r => r.id === recipient.role)?.name}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleRecipientEnabled(recipient.id)}
                    className={`p-1.5 rounded-lg ${recipient.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                  >
                    {recipient.enabled ? <FiCheck /> : <FiX />}
                  </button>
                </div>

                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <div className="flex items-center gap-2">
                    <FiMail className="w-4 h-4" />
                    <span dir="ltr">{recipient.email}</span>
                  </div>
                  {recipient.phone && (
                    <div className="flex items-center gap-2">
                      <FiPhone className="w-4 h-4" />
                      <span dir="ltr">{recipient.phone}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {recipient.alertTypes.map(type => (
                    <span key={type} className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded">
                      {alertTypes.find(t => t.id === type)?.name}
                    </span>
                  ))}
                </div>

                <div className="flex gap-2 pt-3 border-t">
                  <button
                    onClick={() => handleEditRecipient(recipient)}
                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center gap-1"
                  >
                    <FiEdit2 className="w-4 h-4" /> تعديل
                  </button>
                  <button
                    onClick={() => handleDeleteRecipient(recipient.id)}
                    className="px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Groups Tab */}
      {activeTab === 'groups' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">مجموعات المستلمين</h3>
            <button
              onClick={() => { setNewGroup({ name: '', members: [], alertTypes: [] }); setEditingGroup(null); setShowGroupModal(true); }}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
            >
              <FiPlus /> إضافة مجموعة
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map(group => (
              <div key={group.id} className="bg-white rounded-xl border p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <FiUsers className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">{group.name}</h4>
                      <span className="text-sm text-gray-500">{group.members.length} أعضاء</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {group.alertTypes.includes('all') ? (
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-600 rounded">جميع التنبيهات</span>
                  ) : (
                    group.alertTypes.map(type => (
                      <span key={type} className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded">
                        {alertTypes.find(t => t.id === type)?.name}
                      </span>
                    ))
                  )}
                </div>

                <div className="flex -space-x-2 mb-4">
                  {group.members.slice(0, 5).map(memberId => {
                    const member = recipients.find(r => r.id === memberId);
                    return member ? (
                      <div
                        key={memberId}
                        className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold border-2 border-white"
                        title={member.name}
                      >
                        {member.name.charAt(0)}
                      </div>
                    ) : null;
                  })}
                  {group.members.length > 5 && (
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-xs font-bold border-2 border-white">
                      +{group.members.length - 5}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-3 border-t">
                  <button
                    onClick={() => { setEditingGroup(group); setNewGroup(group); setShowGroupModal(true); }}
                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center gap-1"
                  >
                    <FiEdit2 className="w-4 h-4" /> تعديل
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('هل أنت متأكد من حذف هذه المجموعة؟')) {
                        setGroups(prev => prev.filter(g => g.id !== group.id));
                        toast.success('تم حذف المجموعة');
                      }
                    }}
                    className="px-3 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Recipient Modal */}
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
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingRecipient ? 'تعديل المستلم' : 'إضافة مستلم جديد'}
                </h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الاسم *</label>
                  <input
                    type="text"
                    value={newRecipient.name}
                    onChange={(e) => setNewRecipient(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">البريد الإلكتروني *</label>
                  <input
                    type="email"
                    value={newRecipient.email}
                    onChange={(e) => setNewRecipient(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={newRecipient.phone}
                    onChange={(e) => setNewRecipient(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    dir="ltr"
                    placeholder="+966501234567"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الدور</label>
                  <select
                    value={newRecipient.role}
                    onChange={(e) => setNewRecipient(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">أنواع التنبيهات</label>
                  <div className="flex flex-wrap gap-2">
                    {alertTypes.map(type => (
                      <button
                        key={type.id}
                        onClick={() => {
                          setNewRecipient(prev => ({
                            ...prev,
                            alertTypes: prev.alertTypes.includes(type.id)
                              ? prev.alertTypes.filter(t => t !== type.id)
                              : [...prev.alertTypes, type.id]
                          }));
                        }}
                        className={`px-3 py-1.5 rounded-lg text-sm ${
                          newRecipient.alertTypes.includes(type.id)
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {type.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">قنوات الإرسال</label>
                  <div className="flex flex-wrap gap-2">
                    {channelOptions.map(ch => (
                      <button
                        key={ch.id}
                        onClick={() => {
                          setNewRecipient(prev => ({
                            ...prev,
                            channels: prev.channels.includes(ch.id)
                              ? prev.channels.filter(c => c !== ch.id)
                              : [...prev.channels, ch.id]
                          }));
                        }}
                        className={`px-3 py-1.5 rounded-lg text-sm ${
                          newRecipient.channels.includes(ch.id)
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {ch.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setNewRecipient(prev => ({ ...prev, isVIP: !prev.isVIP }))}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                      newRecipient.isVIP ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    <FiStar className={newRecipient.isVIP ? 'fill-yellow-500' : ''} />
                    مستلم VIP (يتجاوز وضع عدم الإزعاج)
                  </button>
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => { setShowModal(false); setEditingRecipient(null); }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveRecipient}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Group Modal */}
      <AnimatePresence>
        {showGroupModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowGroupModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">
                  {editingGroup ? 'تعديل المجموعة' : 'إضافة مجموعة جديدة'}
                </h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم المجموعة *</label>
                  <input
                    type="text"
                    value={newGroup.name}
                    onChange={(e) => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الأعضاء</label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {recipients.map(r => (
                      <label key={r.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newGroup.members.includes(r.id)}
                          onChange={() => {
                            setNewGroup(prev => ({
                              ...prev,
                              members: prev.members.includes(r.id)
                                ? prev.members.filter(m => m !== r.id)
                                : [...prev.members, r.id]
                            }));
                          }}
                          className="w-4 h-4 text-orange-600 rounded"
                        />
                        <span>{r.name}</span>
                        <span className="text-xs text-gray-500">{r.email}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">أنواع التنبيهات</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        setNewGroup(prev => ({
                          ...prev,
                          alertTypes: prev.alertTypes.includes('all') ? [] : ['all']
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-sm ${
                        newGroup.alertTypes.includes('all')
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      الكل
                    </button>
                    {alertTypes.map(type => (
                      <button
                        key={type.id}
                        onClick={() => {
                          if (newGroup.alertTypes.includes('all')) return;
                          setNewGroup(prev => ({
                            ...prev,
                            alertTypes: prev.alertTypes.includes(type.id)
                              ? prev.alertTypes.filter(t => t !== type.id)
                              : [...prev.alertTypes, type.id]
                          }));
                        }}
                        disabled={newGroup.alertTypes.includes('all')}
                        className={`px-3 py-1.5 rounded-lg text-sm ${
                          newGroup.alertTypes.includes(type.id) && !newGroup.alertTypes.includes('all')
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-600'
                        } ${newGroup.alertTypes.includes('all') ? 'opacity-50' : ''}`}
                      >
                        {type.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => { setShowGroupModal(false); setEditingGroup(null); }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveGroup}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                >
                  <FiSave /> حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlertRecipients;