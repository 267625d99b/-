import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiBell, FiMail, FiMessageSquare, FiSmartphone, FiCheck, 
  FiX, FiClock, FiFilter, FiSearch, FiRefreshCw, FiEye,
  FiTrash2, FiDownload, FiCalendar, FiUser, FiTruck
} from 'react-icons/fi';
import { toast } from 'react-toastify';

const AlertHistory = () => {
  const [alerts, setAlerts] = useState([
    {
      id: 1,
      type: 'insurance',
      title: 'انتهاء تأمين المركبة',
      message: 'تأمين المركبة أ ب ج 1234 سينتهي خلال 7 أيام',
      channel: 'email',
      status: 'delivered',
      recipient: 'admin@company.com',
      vehicle: 'أ ب ج 1234',
      created_at: '2024-01-15T09:30:00',
      delivered_at: '2024-01-15T09:30:05',
      read_at: '2024-01-15T10:15:00'
    },
    {
      id: 2,
      type: 'license',
      title: 'انتهاء رخصة المركبة',
      message: 'رخصة المركبة س ص ع 5678 ستنتهي خلال 14 يوم',
      channel: 'system',
      status: 'read',
      recipient: 'النظام',
      vehicle: 'س ص ع 5678',
      created_at: '2024-01-14T14:00:00',
      delivered_at: '2024-01-14T14:00:00',
      read_at: '2024-01-14T14:30:00'
    },
    {
      id: 3,
      type: 'payment',
      title: 'دفعة مستحقة',
      message: 'دفعة بقيمة 5,000 ريال مستحقة للسائق أحمد محمد',
      channel: 'sms',
      status: 'failed',
      recipient: '+966501234567',
      vehicle: null,
      created_at: '2024-01-13T11:00:00',
      error: 'رقم الهاتف غير صحيح'
    },
    {
      id: 4,
      type: 'maintenance',
      title: 'صيانة مستحقة',
      message: 'المركبة ك ل م 9012 تحتاج صيانة دورية',
      channel: 'push',
      status: 'delivered',
      recipient: 'المتصفح',
      vehicle: 'ك ل م 9012',
      created_at: '2024-01-12T08:00:00',
      delivered_at: '2024-01-12T08:00:02'
    }
  ]);

  const [filter, setFilter] = useState({
    type: 'all',
    channel: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: '',
    search: ''
  });

  const [showDetails, setShowDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  const alertTypes = [
    { id: 'all', name: 'الكل' },
    { id: 'insurance', name: 'التأمين' },
    { id: 'license', name: 'الرخص' },
    { id: 'contract', name: 'العقود' },
    { id: 'maintenance', name: 'الصيانة' },
    { id: 'payment', name: 'المدفوعات' }
  ];

  const channels = [
    { id: 'all', name: 'الكل', icon: FiBell },
    { id: 'system', name: 'النظام', icon: FiBell },
    { id: 'email', name: 'البريد', icon: FiMail },
    { id: 'sms', name: 'SMS', icon: FiSmartphone },
    { id: 'whatsapp', name: 'واتساب', icon: FiMessageSquare },
    { id: 'push', name: 'المتصفح', icon: FiBell }
  ];

  const statuses = [
    { id: 'all', name: 'الكل', color: 'gray' },
    { id: 'pending', name: 'قيد الإرسال', color: 'yellow' },
    { id: 'delivered', name: 'تم التسليم', color: 'blue' },
    { id: 'read', name: 'مقروء', color: 'green' },
    { id: 'failed', name: 'فشل', color: 'red' }
  ];

  const getStatusBadge = (status) => {
    const s = statuses.find(st => st.id === status);
    const colors = {
      pending: 'bg-yellow-100 text-yellow-600',
      delivered: 'bg-blue-100 text-blue-600',
      read: 'bg-green-100 text-green-600',
      failed: 'bg-red-100 text-red-600'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
        {s?.name || status}
      </span>
    );
  };

  const getChannelIcon = (channel) => {
    const ch = channels.find(c => c.id === channel);
    const Icon = ch?.icon || FiBell;
    return <Icon className="w-4 h-4" />;
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filter.type !== 'all' && alert.type !== filter.type) return false;
    if (filter.channel !== 'all' && alert.channel !== filter.channel) return false;
    if (filter.status !== 'all' && alert.status !== filter.status) return false;
    if (filter.search && !alert.title.includes(filter.search) && !alert.message.includes(filter.search)) return false;
    return true;
  });

  const handleResend = async (alertId) => {
    toast.info('جاري إعادة الإرسال...');
    setTimeout(() => {
      setAlerts(prev => prev.map(a => 
        a.id === alertId ? { ...a, status: 'delivered', delivered_at: new Date().toISOString() } : a
      ));
      toast.success('تم إعادة الإرسال بنجاح');
    }, 1500);
  };

  const handleDelete = (alertId) => {
    if (confirm('هل أنت متأكد من حذف هذا التنبيه من السجل؟')) {
      setAlerts(prev => prev.filter(a => a.id !== alertId));
      toast.success('تم حذف التنبيه');
    }
  };

  const handleExport = () => {
    toast.success('جاري تصدير السجل...');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ar-SA') + ' ' + date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  };

  // Statistics
  const stats = {
    total: alerts.length,
    delivered: alerts.filter(a => a.status === 'delivered' || a.status === 'read').length,
    read: alerts.filter(a => a.status === 'read').length,
    failed: alerts.filter(a => a.status === 'failed').length
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <FiBell className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-sm text-gray-500">إجمالي التنبيهات</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <FiCheck className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.delivered}</p>
              <p className="text-sm text-gray-500">تم التسليم</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <FiEye className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.read}</p>
              <p className="text-sm text-gray-500">مقروء</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <FiX className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.failed}</p>
              <p className="text-sm text-gray-500">فشل</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={filter.search}
                onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
                className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                placeholder="بحث في التنبيهات..."
              />
            </div>
          </div>
          
          <select
            value={filter.type}
            onChange={(e) => setFilter(prev => ({ ...prev, type: e.target.value }))}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
          >
            {alertTypes.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          
          <select
            value={filter.channel}
            onChange={(e) => setFilter(prev => ({ ...prev, channel: e.target.value }))}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
          >
            {channels.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          
          <select
            value={filter.status}
            onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value }))}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
          >
            {statuses.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
          >
            <FiDownload className="w-4 h-4" /> تصدير
          </button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">التنبيه</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">القناة</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">المستلم</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الحالة</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">التاريخ</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredAlerts.map(alert => (
                <tr key={alert.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-800">{alert.title}</p>
                      <p className="text-sm text-gray-500 line-clamp-1">{alert.message}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {getChannelIcon(alert.channel)}
                      <span className="text-sm text-gray-600">
                        {channels.find(c => c.id === alert.channel)?.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-600">{alert.recipient}</span>
                  </td>
                  <td className="px-4 py-3">
                    {getStatusBadge(alert.status)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-600">{formatDate(alert.created_at)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setShowDetails(alert)}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                        title="التفاصيل"
                      >
                        <FiEye className="w-4 h-4" />
                      </button>
                      {alert.status === 'failed' && (
                        <button
                          onClick={() => handleResend(alert.id)}
                          className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg"
                          title="إعادة الإرسال"
                        >
                          <FiRefreshCw className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(alert.id)}
                        className="p-2 hover:bg-red-100 text-red-600 rounded-lg"
                        title="حذف"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredAlerts.length === 0 && (
          <div className="p-12 text-center">
            <FiBell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">لا توجد تنبيهات مطابقة للفلتر</p>
          </div>
        )}
      </div>

      {/* Details Modal */}
      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowDetails(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800">تفاصيل التنبيه</h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">العنوان:</span>
                  <span className="font-medium">{showDetails.title}</span>
                </div>
                <div>
                  <span className="text-gray-600 block mb-2">الرسالة:</span>
                  <p className="bg-gray-50 p-3 rounded-lg text-sm">{showDetails.message}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">القناة:</span>
                  <div className="flex items-center gap-2">
                    {getChannelIcon(showDetails.channel)}
                    {channels.find(c => c.id === showDetails.channel)?.name}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">المستلم:</span>
                  <span>{showDetails.recipient}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">الحالة:</span>
                  {getStatusBadge(showDetails.status)}
                </div>
                {showDetails.vehicle && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">المركبة:</span>
                    <span className="flex items-center gap-2">
                      <FiTruck className="w-4 h-4" />
                      {showDetails.vehicle}
                    </span>
                  </div>
                )}
                <div className="border-t pt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-gray-500">
                    <span>تاريخ الإنشاء:</span>
                    <span>{formatDate(showDetails.created_at)}</span>
                  </div>
                  {showDetails.delivered_at && (
                    <div className="flex items-center justify-between text-gray-500">
                      <span>تاريخ التسليم:</span>
                      <span>{formatDate(showDetails.delivered_at)}</span>
                    </div>
                  )}
                  {showDetails.read_at && (
                    <div className="flex items-center justify-between text-gray-500">
                      <span>تاريخ القراءة:</span>
                      <span>{formatDate(showDetails.read_at)}</span>
                    </div>
                  )}
                  {showDetails.error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg">
                      <span className="font-medium">سبب الفشل:</span> {showDetails.error}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowDetails(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إغلاق
                </button>
                {showDetails.status === 'failed' && (
                  <button
                    onClick={() => {
                      handleResend(showDetails.id);
                      setShowDetails(null);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <FiRefreshCw /> إعادة الإرسال
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlertHistory;