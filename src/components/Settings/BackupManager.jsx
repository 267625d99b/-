/**
 * Backup Manager - مدير النسخ الاحتياطية
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiDatabase, FiDownload, FiTrash2, FiRefreshCw, FiAlertCircle,
  FiClock, FiSettings, FiPlay,
  FiHardDrive, FiCalendar, FiInfo
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { useTheme } from '../../contexts/ThemeContext';

const BackupManager = () => {
  const { currentTheme } = useTheme();
  const [backups, setBackups] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(null);
  const [autoBackupSettings, setAutoBackupSettings] = useState({
    enabled: false,
    intervalHours: 24
  });
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchBackups();
    fetchStats();
  }, []);

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const response = await api.get('/backup');
      setBackups(response.data?.backups || []);
    } catch (error) {
      console.error('خطأ في جلب النسخ الاحتياطية:', error);
      toast.error('حدث خطأ في جلب النسخ الاحتياطية');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/backup/stats');
      setStats(response.data?.stats);
      setAutoBackupSettings({
        enabled: response.data?.stats?.autoBackupEnabled || false,
        intervalHours: 24
      });
    } catch (error) {
      console.error('خطأ في جلب الإحصائيات:', error);
    }
  };

  const createBackup = async () => {
    try {
      setCreating(true);
      const response = await api.post('/backup/create', { description });
      if (response.data?.success) {
        toast.success('تم إنشاء النسخة الاحتياطية بنجاح');
        setDescription('');
        fetchBackups();
        fetchStats();
      } else {
        toast.error(response.data?.error || 'فشل في إنشاء النسخة');
      }
    } catch (error) {
      console.error('خطأ في إنشاء النسخة الاحتياطية:', error);
      toast.error('حدث خطأ في إنشاء النسخة الاحتياطية');
    } finally {
      setCreating(false);
    }
  };

  const downloadBackup = async (backupId) => {
    try {
      const response = await api.get(`/backup/download/${backupId}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${backupId}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('تم تحميل النسخة الاحتياطية');
    } catch (error) {
      console.error('خطأ في تحميل النسخة الاحتياطية:', error);
      toast.error('حدث خطأ في تحميل النسخة الاحتياطية');
    }
  };

  const restoreBackup = async (backupId) => {
    try {
      setRestoring(backupId);
      const response = await api.post(`/backup/restore/${backupId}`, {
        clearExisting: true,
        skipErrors: true
      });
      
      if (response.data?.success) {
        const { results } = response.data;
        toast.success(`تمت الاستعادة: ${results.restored.length} جدول`);
        setShowRestoreModal(null);
      } else {
        toast.error(response.data?.error || 'فشل في الاستعادة');
      }
    } catch (error) {
      console.error('خطأ في استعادة النسخة:', error);
      toast.error('حدث خطأ في استعادة النسخة الاحتياطية');
    } finally {
      setRestoring(null);
    }
  };

  const deleteBackup = async (backupId) => {
    if (!confirm('هل أنت متأكد من حذف هذه النسخة الاحتياطية؟')) return;
    
    try {
      const response = await api.delete(`/backup/${backupId}`);
      if (response.data?.success) {
        toast.success('تم حذف النسخة الاحتياطية');
        fetchBackups();
        fetchStats();
      } else {
        toast.error(response.data?.error || 'فشل في الحذف');
      }
    } catch (error) {
      console.error('خطأ في حذف النسخة الاحتياطية:', error);
      toast.error('حدث خطأ في حذف النسخة الاحتياطية');
    }
  };

  const toggleAutoBackup = async () => {
    try {
      const newEnabled = !autoBackupSettings.enabled;
      const response = await api.post('/backup/auto', {
        enabled: newEnabled,
        intervalHours: autoBackupSettings.intervalHours
      });
      
      if (response.data?.success) {
        setAutoBackupSettings({ ...autoBackupSettings, enabled: newEnabled });
        toast.success(response.data.message);
        fetchStats();
      }
    } catch (error) {
      toast.error('خطأ في تغيير إعدادات النسخ التلقائي');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTypeLabel = (type) => {
    const types = {
      manual: { label: 'يدوي', color: 'bg-blue-100 text-blue-700' },
      auto: { label: 'تلقائي', color: 'bg-green-100 text-green-700' },
      scheduled: { label: 'مجدول', color: 'bg-purple-100 text-purple-700' }
    };
    return types[type] || { label: type, color: 'bg-gray-100 text-gray-700' };
  };

  const isDark = currentTheme === 'dark';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-900/30' : 'bg-blue-100'}`}>
            <FiDatabase className="text-2xl text-blue-500" />
          </div>
          <div>
            <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
              النسخ الاحتياطي
            </h2>
            <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              إدارة النسخ الاحتياطية لقاعدة البيانات
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 rounded-lg transition-colors ${
              showSettings 
                ? 'bg-blue-100 text-blue-600' 
                : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            title="الإعدادات"
          >
            <FiSettings className="w-5 h-5" />
          </button>
          <button
            onClick={fetchBackups}
            disabled={loading}
            className={`p-2 rounded-lg transition-colors ${
              isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            } disabled:opacity-50`}
            title="تحديث"
          >
            <FiRefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center gap-3">
              <FiDatabase className="text-blue-500 text-xl" />
              <div>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {stats.totalBackups}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>إجمالي النسخ</p>
              </div>
            </div>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center gap-3">
              <FiHardDrive className="text-green-500 text-xl" />
              <div>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {stats.totalSize}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>الحجم الكلي</p>
              </div>
            </div>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center gap-3">
              <FiClock className="text-purple-500 text-xl" />
              <div>
                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {stats.autoBackups}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>نسخ تلقائية</p>
              </div>
            </div>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-white'} border ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center gap-3">
              <FiCalendar className="text-orange-500 text-xl" />
              <div>
                <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {stats.lastBackup ? formatDate(stats.lastBackup.createdAt) : 'لا يوجد'}
                </p>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>آخر نسخة</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`rounded-xl border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
          >
            <div className="p-4 space-y-4">
              <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                إعدادات النسخ الاحتياطي
              </h3>
              
              {/* Auto Backup Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-700'}`}>
                    النسخ الاحتياطي التلقائي
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    إنشاء نسخة احتياطية تلقائياً كل {autoBackupSettings.intervalHours} ساعة
                  </p>
                </div>
                <button
                  onClick={toggleAutoBackup}
                  className={`relative w-14 h-7 rounded-full transition-colors ${
                    autoBackupSettings.enabled ? 'bg-green-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                  }`}
                >
                  <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-transform ${
                    autoBackupSettings.enabled ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>

              {/* Interval Setting */}
              {autoBackupSettings.enabled && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    الفترة الزمنية (بالساعات)
                  </label>
                  <select
                    value={autoBackupSettings.intervalHours}
                    onChange={(e) => setAutoBackupSettings({ ...autoBackupSettings, intervalHours: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg border ${
                      isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                    }`}
                  >
                    <option value={6}>كل 6 ساعات</option>
                    <option value={12}>كل 12 ساعة</option>
                    <option value={24}>كل 24 ساعة (يومياً)</option>
                    <option value={168}>كل أسبوع</option>
                  </select>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Backup */}
      <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h3 className={`font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-800'}`}>
          إنشاء نسخة احتياطية جديدة
        </h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="وصف النسخة الاحتياطية (اختياري)"
            className={`flex-1 px-4 py-2 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300'
            }`}
          />
          <button
            onClick={createBackup}
            disabled={creating}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {creating ? (
              <>
                <FiRefreshCw className="animate-spin" />
                جاري الإنشاء...
              </>
            ) : (
              <>
                <FiDatabase />
                إنشاء نسخة
              </>
            )}
          </button>
        </div>
      </div>

      {/* Warning */}
      <div className={`p-4 rounded-xl border flex items-start gap-3 ${
        isDark ? 'bg-yellow-900/20 border-yellow-800' : 'bg-yellow-50 border-yellow-200'
      }`}>
        <FiAlertCircle className={`flex-shrink-0 mt-0.5 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`} />
        <div className={`text-sm ${isDark ? 'text-yellow-300' : 'text-yellow-800'}`}>
          <p className="font-semibold mb-1">تنبيه مهم:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>يتم الاحتفاظ بآخر 30 نسخة احتياطية تلقائياً</li>
            <li>استعادة النسخة الاحتياطية ستحل محل البيانات الحالية</li>
            <li>قم بتحميل النسخ الاحتياطية وحفظها في مكان آمن</li>
          </ul>
        </div>
      </div>

      {/* Backups List */}
      <div className={`rounded-xl border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className={`px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>
            النسخ الاحتياطية ({backups.length})
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <FiRefreshCw className={`w-12 h-12 mx-auto mb-4 animate-spin ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
            <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>جاري التحميل...</p>
          </div>
        ) : backups.length === 0 ? (
          <div className="text-center py-12">
            <FiDatabase className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
            <p className={`mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>لا توجد نسخ احتياطية</p>
            <button onClick={createBackup} className="btn-primary">
              إنشاء أول نسخة احتياطية
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {backups.map((backup) => {
              const typeInfo = getTypeLabel(backup.type);
              
              return (
                <div
                  key={backup.id}
                  className={`p-4 hover:${isDark ? 'bg-gray-700/50' : 'bg-gray-50'} transition-colors`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-blue-50'}`}>
                        <FiDatabase className="text-blue-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {backup.id}
                          </p>
                          <span className={`px-2 py-0.5 rounded-full text-xs ${typeInfo.color}`}>
                            {typeInfo.label}
                          </span>
                        </div>
                        {backup.description && (
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {backup.description}
                          </p>
                        )}
                        <div className={`flex items-center gap-4 text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          <span className="flex items-center gap-1">
                            <FiHardDrive className="w-3 h-3" />
                            {backup.fileSizeFormatted}
                          </span>
                          <span className="flex items-center gap-1">
                            <FiCalendar className="w-3 h-3" />
                            {formatDate(backup.createdAt)}
                          </span>
                          {backup.stats && (
                            <span className="flex items-center gap-1">
                              <FiInfo className="w-3 h-3" />
                              {backup.stats.totalRecords} سجل
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowRestoreModal(backup)}
                        className={`p-2 rounded-lg transition-colors ${
                          isDark ? 'text-green-400 hover:bg-green-900/30' : 'text-green-600 hover:bg-green-50'
                        }`}
                        title="استعادة"
                      >
                        <FiPlay className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => downloadBackup(backup.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          isDark ? 'text-blue-400 hover:bg-blue-900/30' : 'text-blue-600 hover:bg-blue-50'
                        }`}
                        title="تحميل"
                      >
                        <FiDownload className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => deleteBackup(backup.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          isDark ? 'text-red-400 hover:bg-red-900/30' : 'text-red-600 hover:bg-red-50'
                        }`}
                        title="حذف"
                      >
                        <FiTrash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Restore Modal */}
      <AnimatePresence>
        {showRestoreModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setShowRestoreModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className={`rounded-2xl shadow-xl w-full max-w-md ${isDark ? 'bg-gray-800' : 'bg-white'}`}
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-yellow-100 rounded-full">
                    <FiAlertCircle className="text-yellow-600 text-xl" />
                  </div>
                  <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    تأكيد الاستعادة
                  </h3>
                </div>
                
                <p className={`mb-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  هل أنت متأكد من استعادة النسخة الاحتياطية؟
                </p>
                
                <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-800'}`}>
                    {showRestoreModal.id}
                  </p>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {formatDate(showRestoreModal.createdAt)}
                  </p>
                </div>

                <div className={`p-3 rounded-lg mb-4 ${isDark ? 'bg-red-900/20' : 'bg-red-50'}`}>
                  <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-600'}`}>
                    ⚠️ سيتم استبدال جميع البيانات الحالية بالبيانات من النسخة الاحتياطية
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowRestoreModal(null)}
                    className={`flex-1 py-2 rounded-lg border ${
                      isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    إلغاء
                  </button>
                  <button
                    onClick={() => restoreBackup(showRestoreModal.id)}
                    disabled={restoring}
                    className="flex-1 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {restoring ? (
                      <>
                        <FiRefreshCw className="animate-spin" />
                        جاري الاستعادة...
                      </>
                    ) : (
                      <>
                        <FiPlay />
                        استعادة
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BackupManager;
