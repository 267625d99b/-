import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiBell, FiMail, FiMessageSquare, FiSmartphone, FiClock,
  FiPlus, FiEdit2, FiTrash2, FiSave, FiCheck, FiX,
  FiAlertTriangle, FiAlertCircle, FiInfo, FiVolume2,
  FiVolumeX, FiCalendar, FiUsers, FiSettings, FiSend,
  FiRefreshCw, FiFilter, FiToggleLeft, FiToggleRight,
  FiFileText, FiList, FiUserPlus
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import AlertTemplates from './AlertTemplates';
import AlertHistory from './AlertHistory';
import AlertRecipients from './AlertRecipients';

const AdvancedAlertSettings = () => {
  const [activeTab, setActiveTab] = useState('levels');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // مستويات التنبيه
  const [alertLevels, setAlertLevels] = useState([
    { id: 1, name: 'تنبيه مبكر', days: 30, color: '#3B82F6', icon: 'info', sound: 'soft', enabled: true },
    { id: 2, name: 'تنبيه متوسط', days: 14, color: '#F59E0B', icon: 'warning', sound: 'medium', enabled: true },
    { id: 3, name: 'تنبيه عاجل', days: 7, color: '#EF4444', icon: 'alert', sound: 'urgent', enabled: true },
    { id: 4, name: 'تنبيه حرج', days: 0, color: '#DC2626', icon: 'critical', sound: 'critical', enabled: true }
  ]);
  
  // أنواع التنبيهات
  const [alertTypes, setAlertTypes] = useState([
    { id: 'insurance', name: 'انتهاء التأمين', enabled: true, channels: ['system', 'email'], levels: [1, 2, 3, 4] },
    { id: 'license', name: 'انتهاء الرخص', enabled: true, channels: ['system', 'email'], levels: [1, 2, 3, 4] },
    { id: 'contract', name: 'انتهاء العقود', enabled: true, channels: ['system', 'email'], levels: [1, 2, 3] },
    { id: 'maintenance', name: 'صيانة مستحقة', enabled: true, channels: ['system'], levels: [2, 3] },
    { id: 'payment_due', name: 'دفعات مستحقة', enabled: true, channels: ['system', 'email'], levels: [1, 2, 3, 4] },
    { id: 'payment_overdue', name: 'دفعات متأخرة', enabled: true, channels: ['system', 'email', 'sms'], levels: [3, 4] }
  ]);
  
  // قنوات الإشعارات
  const [channels, setChannels] = useState({
    system: { enabled: true, name: 'إشعارات النظام' },
    email: { enabled: true, name: 'البريد الإلكتروني', config: { template: 'default' } },
    sms: { enabled: false, name: 'رسائل SMS', config: { provider: '', apiKey: '' } },
    whatsapp: { enabled: false, name: 'واتساب', config: { number: '' } },
    push: { enabled: true, name: 'إشعارات المتصفح' }
  });
  
  // جدولة الإشعارات
  const [schedule, setSchedule] = useState({
    send_time: '09:00',
    send_days: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'],
    digest_enabled: false,
    digest_time: '08:00',
    dnd_enabled: false,
    dnd_start: '22:00',
    dnd_end: '07:00',
    auto_remind: true,
    remind_interval: 24
  });
  
  // إشعارات مخصصة
  const [customAlerts, setCustomAlerts] = useState([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingCustom, setEditingCustom] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/alerts');
      if (res.data) {
        // تحميل الإعدادات من السيرفر
      }
    } catch (error) {
      console.log('Using default settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/settings/alerts', {
        alert_levels: alertLevels,
        alert_types: alertTypes,
        channels,
        schedule,
        custom_alerts: customAlerts
      });
      toast.success('تم حفظ إعدادات التنبيهات');
    } catch (error) {
      toast.error('خطأ في الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'levels', label: 'مستويات التنبيه', icon: FiAlertTriangle },
    { id: 'types', label: 'أنواع التنبيهات', icon: FiBell },
    { id: 'channels', label: 'قنوات الإشعارات', icon: FiSend },
    { id: 'schedule', label: 'الجدولة', icon: FiClock },
    { id: 'custom', label: 'إشعارات مخصصة', icon: FiSettings },
    { id: 'templates', label: 'قوالب الرسائل', icon: FiFileText },
    { id: 'recipients', label: 'المستلمين', icon: FiUserPlus },
    { id: 'history', label: 'سجل التنبيهات', icon: FiList }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiBell className="text-orange-600" />
            إعدادات التنبيهات المتقدمة
          </h2>
          <p className="text-gray-600 mt-1">تخصيص كامل لنظام التنبيهات والإشعارات</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2 disabled:bg-gray-300"
        >
          {saving ? <FiRefreshCw className="animate-spin" /> : <FiSave />}
          حفظ التغييرات
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-white shadow-md text-orange-600 font-bold' 
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Alert Levels Tab */}
      {activeTab === 'levels' && (
        <AlertLevelsTab
          levels={alertLevels}
          setLevels={setAlertLevels}
        />
      )}

      {/* Alert Types Tab */}
      {activeTab === 'types' && (
        <AlertTypesTab
          types={alertTypes}
          setTypes={setAlertTypes}
          levels={alertLevels}
          channels={channels}
        />
      )}

      {/* Channels Tab */}
      {activeTab === 'channels' && (
        <ChannelsTab
          channels={channels}
          setChannels={setChannels}
        />
      )}

      {/* Schedule Tab */}
      {activeTab === 'schedule' && (
        <ScheduleTab
          schedule={schedule}
          setSchedule={setSchedule}
        />
      )}

      {/* Custom Alerts Tab */}
      {activeTab === 'custom' && (
        <CustomAlertsTab
          alerts={customAlerts}
          setAlerts={setCustomAlerts}
          showModal={showCustomModal}
          setShowModal={setShowCustomModal}
          editingAlert={editingCustom}
          setEditingAlert={setEditingCustom}
        />
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <AlertTemplates />
      )}

      {/* Recipients Tab */}
      {activeTab === 'recipients' && (
        <AlertRecipients />
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <AlertHistory />
      )}
    </div>
  );
};


// Alert Levels Tab
const AlertLevelsTab = ({ levels, setLevels }) => {
  const [editingLevel, setEditingLevel] = useState(null);

  const icons = [
    { id: 'info', icon: FiInfo, label: 'معلومات' },
    { id: 'warning', icon: FiAlertCircle, label: 'تحذير' },
    { id: 'alert', icon: FiAlertTriangle, label: 'تنبيه' },
    { id: 'critical', icon: FiBell, label: 'حرج' }
  ];

  const sounds = [
    { id: 'none', label: 'بدون صوت' },
    { id: 'soft', label: 'صوت خفيف' },
    { id: 'medium', label: 'صوت متوسط' },
    { id: 'urgent', label: 'صوت عاجل' },
    { id: 'critical', label: 'صوت حرج' }
  ];

  const updateLevel = (id, field, value) => {
    setLevels(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const toggleLevel = (id) => {
    setLevels(prev => prev.map(l => l.id === id ? { ...l, enabled: !l.enabled } : l));
  };

  const playSound = (soundId) => {
    // محاكاة تشغيل الصوت
    toast.info(`تشغيل صوت: ${sounds.find(s => s.id === soundId)?.label}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-blue-800 text-sm">
          <FiInfo className="inline ml-2" />
          مستويات التنبيه تحدد متى وكيف يتم إرسال الإشعارات قبل انتهاء الصلاحية
        </p>
      </div>

      {/* Levels */}
      <div className="space-y-4">
        {levels.map((level, index) => {
          const IconComponent = icons.find(i => i.id === level.icon)?.icon || FiBell;
          
          return (
            <div
              key={level.id}
              className={`bg-white rounded-xl border p-5 ${!level.enabled ? 'opacity-60' : ''}`}
              style={{ borderRightWidth: '4px', borderRightColor: level.color }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${level.color}20` }}
                  >
                    <IconComponent style={{ color: level.color }} className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{level.name}</h4>
                    <p className="text-sm text-gray-500">
                      {level.days === 0 ? 'يوم الانتهاء' : `قبل ${level.days} يوم`}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => playSound(level.sound)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                    title="تشغيل الصوت"
                  >
                    {level.sound === 'none' ? <FiVolumeX /> : <FiVolume2 />}
                  </button>
                  <button
                    onClick={() => setEditingLevel(editingLevel === level.id ? null : level.id)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <FiEdit2 />
                  </button>
                  <button
                    onClick={() => toggleLevel(level.id)}
                    className={`p-2 rounded-lg ${level.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                  >
                    {level.enabled ? <FiToggleRight className="w-5 h-5" /> : <FiToggleLeft className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Edit Panel */}
              <AnimatePresence>
                {editingLevel === level.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t pt-4 mt-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستوى</label>
                        <input
                          type="text"
                          value={level.name}
                          onChange={(e) => updateLevel(level.id, 'name', e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">الأيام قبل الانتهاء</label>
                        <input
                          type="number"
                          value={level.days}
                          onChange={(e) => updateLevel(level.id, 'days', parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                          min="0"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">اللون</label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={level.color}
                            onChange={(e) => updateLevel(level.id, 'color', e.target.value)}
                            className="w-12 h-10 rounded-lg cursor-pointer border-0"
                          />
                          <input
                            type="text"
                            value={level.color}
                            onChange={(e) => updateLevel(level.id, 'color', e.target.value)}
                            className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                            dir="ltr"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">الصوت</label>
                        <select
                          value={level.sound}
                          onChange={(e) => updateLevel(level.id, 'sound', e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                        >
                          {sounds.map(s => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Preview */}
      <div className="bg-gray-50 rounded-xl p-6">
        <h4 className="font-bold text-gray-800 mb-4">معاينة التنبيهات</h4>
        <div className="flex flex-wrap gap-3">
          {levels.filter(l => l.enabled).map(level => {
            const IconComponent = icons.find(i => i.id === level.icon)?.icon || FiBell;
            return (
              <div
                key={level.id}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-white"
                style={{ backgroundColor: level.color }}
              >
                <IconComponent className="w-4 h-4" />
                <span className="text-sm font-medium">{level.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};


// Alert Types Tab
const AlertTypesTab = ({ types, setTypes, levels, channels }) => {
  const toggleType = (id) => {
    setTypes(prev => prev.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
  };

  const toggleChannel = (typeId, channelId) => {
    setTypes(prev => prev.map(t => {
      if (t.id === typeId) {
        const newChannels = t.channels.includes(channelId)
          ? t.channels.filter(c => c !== channelId)
          : [...t.channels, channelId];
        return { ...t, channels: newChannels };
      }
      return t;
    }));
  };

  const toggleLevel = (typeId, levelId) => {
    setTypes(prev => prev.map(t => {
      if (t.id === typeId) {
        const newLevels = t.levels.includes(levelId)
          ? t.levels.filter(l => l !== levelId)
          : [...t.levels, levelId];
        return { ...t, levels: newLevels };
      }
      return t;
    }));
  };

  const channelIcons = {
    system: FiBell,
    email: FiMail,
    sms: FiSmartphone,
    whatsapp: FiMessageSquare,
    push: FiBell
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Types List */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 font-medium text-gray-700 text-sm">
          <div className="col-span-3">نوع التنبيه</div>
          <div className="col-span-4">مستويات التنبيه</div>
          <div className="col-span-4">قنوات الإرسال</div>
          <div className="col-span-1">الحالة</div>
        </div>
        
        {types.map(type => (
          <div
            key={type.id}
            className={`grid grid-cols-12 gap-4 p-4 items-center border-t ${!type.enabled ? 'bg-gray-50 opacity-60' : ''}`}
          >
            <div className="col-span-3">
              <span className="font-medium text-gray-800">{type.name}</span>
            </div>
            
            <div className="col-span-4">
              <div className="flex flex-wrap gap-1">
                {levels.map(level => (
                  <button
                    key={level.id}
                    onClick={() => toggleLevel(type.id, level.id)}
                    disabled={!type.enabled}
                    className={`px-2 py-1 text-xs rounded-full transition-all ${
                      type.levels.includes(level.id)
                        ? 'text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                    style={type.levels.includes(level.id) ? { backgroundColor: level.color } : {}}
                  >
                    {level.days === 0 ? 'يوم' : `${level.days}d`}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="col-span-4">
              <div className="flex flex-wrap gap-1">
                {Object.entries(channels).map(([key, channel]) => {
                  const Icon = channelIcons[key] || FiBell;
                  return (
                    <button
                      key={key}
                      onClick={() => toggleChannel(type.id, key)}
                      disabled={!type.enabled || !channel.enabled}
                      className={`p-2 rounded-lg transition-all ${
                        type.channels.includes(key) && channel.enabled
                          ? 'bg-orange-100 text-orange-600'
                          : 'bg-gray-100 text-gray-400'
                      } ${!channel.enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      title={channel.name}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div className="col-span-1">
              <button
                onClick={() => toggleType(type.id)}
                className={`p-2 rounded-lg ${type.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
              >
                {type.enabled ? <FiCheck /> : <FiX />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="bg-gray-50 rounded-xl p-4">
        <h4 className="font-medium text-gray-700 mb-3">دليل الألوان</h4>
        <div className="flex flex-wrap gap-4">
          {levels.map(level => (
            <div key={level.id} className="flex items-center gap-2">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: level.color }}
              />
              <span className="text-sm text-gray-600">
                {level.name} ({level.days === 0 ? 'يوم الانتهاء' : `${level.days} يوم`})
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};


// Channels Tab
const ChannelsTab = ({ channels, setChannels }) => {
  const [showEmailConfig, setShowEmailConfig] = useState(false);
  const [showSmsConfig, setShowSmsConfig] = useState(false);

  const toggleChannel = (key) => {
    setChannels(prev => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled }
    }));
  };

  const updateConfig = (key, config) => {
    setChannels(prev => ({
      ...prev,
      [key]: { ...prev[key], config: { ...prev[key].config, ...config } }
    }));
  };

  const testChannel = (key) => {
    toast.info(`جاري اختبار ${channels[key].name}...`);
    setTimeout(() => {
      toast.success(`تم إرسال رسالة اختبار عبر ${channels[key].name}`);
    }, 1500);
  };

  const channelDetails = {
    system: {
      icon: FiBell,
      description: 'إشعارات تظهر داخل النظام',
      color: 'blue'
    },
    email: {
      icon: FiMail,
      description: 'إرسال إشعارات عبر البريد الإلكتروني',
      color: 'green',
      hasConfig: true
    },
    sms: {
      icon: FiSmartphone,
      description: 'إرسال رسائل SMS قصيرة',
      color: 'purple',
      hasConfig: true
    },
    whatsapp: {
      icon: FiMessageSquare,
      description: 'إرسال رسائل واتساب',
      color: 'emerald',
      hasConfig: true
    },
    push: {
      icon: FiBell,
      description: 'إشعارات المتصفح (Push Notifications)',
      color: 'orange'
    }
  };

  const emailTemplates = [
    { id: 'default', name: 'القالب الافتراضي' },
    { id: 'modern', name: 'قالب عصري' },
    { id: 'minimal', name: 'قالب بسيط' },
    { id: 'professional', name: 'قالب احترافي' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Channels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(channels).map(([key, channel]) => {
          const details = channelDetails[key];
          const Icon = details?.icon || FiBell;
          
          return (
            <div
              key={key}
              className={`bg-white rounded-xl border p-5 ${!channel.enabled ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${details?.color}-100`}>
                    <Icon className={`w-6 h-6 text-${details?.color}-600`} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{channel.name}</h4>
                    <p className="text-sm text-gray-500">{details?.description}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => toggleChannel(key)}
                  className={`p-2 rounded-lg ${channel.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                >
                  {channel.enabled ? <FiToggleRight className="w-6 h-6" /> : <FiToggleLeft className="w-6 h-6" />}
                </button>
              </div>

              {channel.enabled && (
                <div className="flex gap-2">
                  <button
                    onClick={() => testChannel(key)}
                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center gap-2"
                  >
                    <FiSend className="w-4 h-4" /> اختبار
                  </button>
                  {details?.hasConfig && (
                    <button
                      onClick={() => {
                        if (key === 'email') setShowEmailConfig(true);
                        if (key === 'sms') setShowSmsConfig(true);
                      }}
                      className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      <FiSettings className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Email Config Modal */}
      <AnimatePresence>
        {showEmailConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowEmailConfig(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <FiMail className="text-green-600" />
                  إعدادات البريد الإلكتروني
                </h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">قالب البريد</label>
                  <select
                    value={channels.email.config?.template || 'default'}
                    onChange={(e) => updateConfig('email', { template: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    {emailTemplates.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">بريد المرسل</label>
                  <input
                    type="email"
                    value={channels.email.config?.sender || ''}
                    onChange={(e) => updateConfig('email', { sender: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="noreply@company.com"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم المرسل</label>
                  <input
                    type="text"
                    value={channels.email.config?.senderName || ''}
                    onChange={(e) => updateConfig('email', { senderName: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="نظام إدارة الأسطول"
                  />
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowEmailConfig(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إغلاق
                </button>
                <button
                  onClick={() => {
                    toast.success('تم حفظ إعدادات البريد');
                    setShowEmailConfig(false);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SMS Config Modal */}
      <AnimatePresence>
        {showSmsConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowSmsConfig(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <FiSmartphone className="text-purple-600" />
                  إعدادات SMS
                </h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">مزود الخدمة</label>
                  <select
                    value={channels.sms.config?.provider || ''}
                    onChange={(e) => updateConfig('sms', { provider: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">اختر المزود</option>
                    <option value="unifonic">Unifonic</option>
                    <option value="twilio">Twilio</option>
                    <option value="mobily">Mobily</option>
                    <option value="yamamah">Yamamah</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
                  <input
                    type="password"
                    value={channels.sms.config?.apiKey || ''}
                    onChange={(e) => updateConfig('sms', { apiKey: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">اسم المرسل</label>
                  <input
                    type="text"
                    value={channels.sms.config?.senderId || ''}
                    onChange={(e) => updateConfig('sms', { senderId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                    maxLength={11}
                    dir="ltr"
                  />
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end">
                <button
                  onClick={() => setShowSmsConfig(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إغلاق
                </button>
                <button
                  onClick={() => {
                    toast.success('تم حفظ إعدادات SMS');
                    setShowSmsConfig(false);
                  }}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  حفظ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};


// Schedule Tab - جدولة الإشعارات
const ScheduleTab = ({ schedule, setSchedule }) => {
  const days = [
    { id: 'saturday', name: 'السبت' },
    { id: 'sunday', name: 'الأحد' },
    { id: 'monday', name: 'الاثنين' },
    { id: 'tuesday', name: 'الثلاثاء' },
    { id: 'wednesday', name: 'الأربعاء' },
    { id: 'thursday', name: 'الخميس' },
    { id: 'friday', name: 'الجمعة' }
  ];

  const toggleDay = (dayId) => {
    setSchedule(prev => ({
      ...prev,
      send_days: prev.send_days.includes(dayId)
        ? prev.send_days.filter(d => d !== dayId)
        : [...prev.send_days, dayId]
    }));
  };

  const updateSchedule = (field, value) => {
    setSchedule(prev => ({ ...prev, [field]: value }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* وقت الإرسال */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiClock className="text-orange-600" />
          وقت إرسال الإشعارات
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">وقت الإرسال الافتراضي</label>
            <input
              type="time"
              value={schedule.send_time}
              onChange={(e) => updateSchedule('send_time', e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 text-lg"
            />
            <p className="text-sm text-gray-500 mt-1">الوقت الذي سيتم فيه إرسال الإشعارات</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">فترة إعادة التذكير (بالساعات)</label>
            <input
              type="number"
              value={schedule.remind_interval}
              onChange={(e) => updateSchedule('remind_interval', parseInt(e.target.value) || 24)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500"
              min="1"
              max="168"
            />
            <p className="text-sm text-gray-500 mt-1">إعادة التذكير كل X ساعة للتنبيهات غير المقروءة</p>
          </div>
        </div>
      </div>

      {/* أيام الإرسال */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FiCalendar className="text-blue-600" />
          أيام إرسال الإشعارات
        </h3>
        
        <div className="flex flex-wrap gap-2">
          {days.map(day => (
            <button
              key={day.id}
              onClick={() => toggleDay(day.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                schedule.send_days.includes(day.id)
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {day.name}
            </button>
          ))}
        </div>
        <p className="text-sm text-gray-500 mt-3">اختر الأيام التي سيتم فيها إرسال الإشعارات</p>
      </div>

      {/* الملخص اليومي */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiMail className="text-green-600" />
              الملخص اليومي
            </h3>
            <p className="text-sm text-gray-500">إرسال ملخص بجميع التنبيهات مرة واحدة</p>
          </div>
          <button
            onClick={() => updateSchedule('digest_enabled', !schedule.digest_enabled)}
            className={`p-2 rounded-lg ${schedule.digest_enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
          >
            {schedule.digest_enabled ? <FiToggleRight className="w-6 h-6" /> : <FiToggleLeft className="w-6 h-6" />}
          </button>
        </div>
        
        {schedule.digest_enabled && (
          <div className="mt-4 pt-4 border-t">
            <label className="block text-sm font-medium text-gray-700 mb-2">وقت إرسال الملخص</label>
            <input
              type="time"
              value={schedule.digest_time}
              onChange={(e) => updateSchedule('digest_time', e.target.value)}
              className="w-full md:w-48 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        )}
      </div>

      {/* وضع عدم الإزعاج */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiVolumeX className="text-purple-600" />
              وضع عدم الإزعاج
            </h3>
            <p className="text-sm text-gray-500">إيقاف الإشعارات خلال فترة محددة</p>
          </div>
          <button
            onClick={() => updateSchedule('dnd_enabled', !schedule.dnd_enabled)}
            className={`p-2 rounded-lg ${schedule.dnd_enabled ? 'bg-purple-100 text-purple-600' : 'bg-gray-100 text-gray-400'}`}
          >
            {schedule.dnd_enabled ? <FiToggleRight className="w-6 h-6" /> : <FiToggleLeft className="w-6 h-6" />}
          </button>
        </div>
        
        {schedule.dnd_enabled && (
          <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">من الساعة</label>
              <input
                type="time"
                value={schedule.dnd_start}
                onChange={(e) => updateSchedule('dnd_start', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">إلى الساعة</label>
              <input
                type="time"
                value={schedule.dnd_end}
                onChange={(e) => updateSchedule('dnd_end', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* إعادة التذكير التلقائي */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FiRefreshCw className="text-orange-600" />
              إعادة التذكير التلقائي
            </h3>
            <p className="text-sm text-gray-500">إعادة إرسال التنبيهات غير المقروءة تلقائياً</p>
          </div>
          <button
            onClick={() => updateSchedule('auto_remind', !schedule.auto_remind)}
            className={`p-2 rounded-lg ${schedule.auto_remind ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-400'}`}
          >
            {schedule.auto_remind ? <FiToggleRight className="w-6 h-6" /> : <FiToggleLeft className="w-6 h-6" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
};


// Custom Alerts Tab - إشعارات مخصصة
const CustomAlertsTab = ({ alerts, setAlerts, showModal, setShowModal, editingAlert, setEditingAlert }) => {
  const [newAlert, setNewAlert] = useState({
    name: '',
    description: '',
    condition_type: 'date',
    condition_field: '',
    condition_operator: 'equals',
    condition_value: '',
    message: '',
    channels: ['system'],
    recipients: [],
    enabled: true,
    priority: 'normal'
  });

  const conditionTypes = [
    { id: 'date', name: 'تاريخ', fields: ['expiry_date', 'created_at', 'next_maintenance'] },
    { id: 'number', name: 'رقم', fields: ['amount', 'mileage', 'balance'] },
    { id: 'status', name: 'حالة', fields: ['status', 'payment_status', 'vehicle_status'] }
  ];

  const operators = {
    date: [
      { id: 'before_days', name: 'قبل X يوم' },
      { id: 'after_days', name: 'بعد X يوم' },
      { id: 'on_date', name: 'في تاريخ محدد' }
    ],
    number: [
      { id: 'equals', name: 'يساوي' },
      { id: 'greater', name: 'أكبر من' },
      { id: 'less', name: 'أقل من' },
      { id: 'between', name: 'بين' }
    ],
    status: [
      { id: 'equals', name: 'يساوي' },
      { id: 'not_equals', name: 'لا يساوي' },
      { id: 'in', name: 'ضمن' }
    ]
  };

  const priorities = [
    { id: 'low', name: 'منخفضة', color: 'gray' },
    { id: 'normal', name: 'عادية', color: 'blue' },
    { id: 'high', name: 'عالية', color: 'orange' },
    { id: 'critical', name: 'حرجة', color: 'red' }
  ];

  const handleSaveAlert = () => {
    if (!newAlert.name || !newAlert.condition_field) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    if (editingAlert) {
      setAlerts(prev => prev.map(a => a.id === editingAlert.id ? { ...newAlert, id: editingAlert.id } : a));
      toast.success('تم تحديث التنبيه المخصص');
    } else {
      setAlerts(prev => [...prev, { ...newAlert, id: Date.now() }]);
      toast.success('تم إضافة تنبيه مخصص جديد');
    }

    setShowModal(false);
    setEditingAlert(null);
    setNewAlert({
      name: '',
      description: '',
      condition_type: 'date',
      condition_field: '',
      condition_operator: 'equals',
      condition_value: '',
      message: '',
      channels: ['system'],
      recipients: [],
      enabled: true,
      priority: 'normal'
    });
  };

  const handleEditAlert = (alert) => {
    setEditingAlert(alert);
    setNewAlert(alert);
    setShowModal(true);
  };

  const handleDeleteAlert = (id) => {
    if (confirm('هل أنت متأكد من حذف هذا التنبيه؟')) {
      setAlerts(prev => prev.filter(a => a.id !== id));
      toast.success('تم حذف التنبيه');
    }
  };

  const toggleAlertEnabled = (id) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">إشعارات مخصصة</h3>
          <p className="text-sm text-gray-500">إنشاء تنبيهات بشروط مخصصة</p>
        </div>
        <button
          onClick={() => {
            setEditingAlert(null);
            setNewAlert({
              name: '',
              description: '',
              condition_type: 'date',
              condition_field: '',
              condition_operator: 'equals',
              condition_value: '',
              message: '',
              channels: ['system'],
              recipients: [],
              enabled: true,
              priority: 'normal'
            });
            setShowModal(true);
          }}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
        >
          <FiPlus /> إضافة تنبيه
        </button>
      </div>

      {/* Alerts List */}
      {alerts.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <FiBell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h4 className="text-lg font-medium text-gray-600 mb-2">لا توجد تنبيهات مخصصة</h4>
          <p className="text-gray-500 mb-4">قم بإنشاء تنبيهات مخصصة بشروط خاصة</p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            إنشاء أول تنبيه
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map(alert => {
            const priority = priorities.find(p => p.id === alert.priority);
            return (
              <div
                key={alert.id}
                className={`bg-white rounded-xl border p-5 ${!alert.enabled ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${priority?.color}-100`}>
                      <FiBell className={`w-6 h-6 text-${priority?.color}-600`} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800 flex items-center gap-2">
                        {alert.name}
                        <span className={`px-2 py-0.5 text-xs rounded-full bg-${priority?.color}-100 text-${priority?.color}-600`}>
                          {priority?.name}
                        </span>
                      </h4>
                      <p className="text-sm text-gray-500 mt-1">{alert.description || 'بدون وصف'}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                        <span>الشرط: {alert.condition_field} {alert.condition_operator} {alert.condition_value}</span>
                        <span>القنوات: {alert.channels.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEditAlert(alert)}
                      className="p-2 hover:bg-gray-100 rounded-lg"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAlert(alert.id)}
                      className="p-2 hover:bg-red-100 text-red-600 rounded-lg"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleAlertEnabled(alert.id)}
                      className={`p-2 rounded-lg ${alert.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                    >
                      {alert.enabled ? <FiToggleRight className="w-5 h-5" /> : <FiToggleLeft className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b sticky top-0 bg-white">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <FiSettings className="text-orange-600" />
                  {editingAlert ? 'تعديل التنبيه' : 'إضافة تنبيه مخصص'}
                </h3>
              </div>
              
              <div className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">اسم التنبيه *</label>
                    <input
                      type="text"
                      value={newAlert.name}
                      onChange={(e) => setNewAlert(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                      placeholder="مثال: تنبيه الرصيد المنخفض"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">الأولوية</label>
                    <select
                      value={newAlert.priority}
                      onChange={(e) => setNewAlert(prev => ({ ...prev, priority: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    >
                      {priorities.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
                  <textarea
                    value={newAlert.description}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    rows={2}
                    placeholder="وصف مختصر للتنبيه"
                  />
                </div>

                {/* Condition */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h4 className="font-medium text-gray-800 mb-4">شرط التنبيه</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">نوع الشرط</label>
                      <select
                        value={newAlert.condition_type}
                        onChange={(e) => setNewAlert(prev => ({ 
                          ...prev, 
                          condition_type: e.target.value,
                          condition_field: '',
                          condition_operator: ''
                        }))}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                      >
                        {conditionTypes.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">الحقل *</label>
                      <select
                        value={newAlert.condition_field}
                        onChange={(e) => setNewAlert(prev => ({ ...prev, condition_field: e.target.value }))}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="">اختر الحقل</option>
                        {conditionTypes.find(t => t.id === newAlert.condition_type)?.fields.map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">العملية</label>
                      <select
                        value={newAlert.condition_operator}
                        onChange={(e) => setNewAlert(prev => ({ ...prev, condition_operator: e.target.value }))}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="">اختر العملية</option>
                        {operators[newAlert.condition_type]?.map(o => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">القيمة</label>
                    <input
                      type="text"
                      value={newAlert.condition_value}
                      onChange={(e) => setNewAlert(prev => ({ ...prev, condition_value: e.target.value }))}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                      placeholder="أدخل القيمة"
                    />
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">رسالة التنبيه</label>
                  <textarea
                    value={newAlert.message}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, message: e.target.value }))}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500"
                    rows={3}
                    placeholder="الرسالة التي ستظهر عند تفعيل التنبيه. يمكنك استخدام {field_name} للقيم الديناميكية"
                  />
                </div>

                {/* Channels */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">قنوات الإرسال</label>
                  <div className="flex flex-wrap gap-2">
                    {['system', 'email', 'sms', 'whatsapp', 'push'].map(channel => (
                      <button
                        key={channel}
                        onClick={() => {
                          setNewAlert(prev => ({
                            ...prev,
                            channels: prev.channels.includes(channel)
                              ? prev.channels.filter(c => c !== channel)
                              : [...prev.channels, channel]
                          }));
                        }}
                        className={`px-4 py-2 rounded-lg font-medium transition-all ${
                          newAlert.channels.includes(channel)
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {channel === 'system' && 'النظام'}
                        {channel === 'email' && 'البريد'}
                        {channel === 'sms' && 'SMS'}
                        {channel === 'whatsapp' && 'واتساب'}
                        {channel === 'push' && 'المتصفح'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="p-6 border-t flex gap-3 justify-end sticky bottom-0 bg-white">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingAlert(null);
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveAlert}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                >
                  <FiSave /> {editingAlert ? 'تحديث' : 'حفظ'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default AdvancedAlertSettings;