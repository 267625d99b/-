import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiBell, FiAlertTriangle, FiClock, FiCalendar, FiDollarSign, 
  FiPhone, FiMail, FiX, FiRefreshCw, FiChevronDown, FiChevronUp,
  FiMessageSquare, FiCheck
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

const PaymentReminders = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState(null);
  const [expandedSection, setExpandedSection] = useState('overdue');
  const [daysFilter, setDaysFilter] = useState(7);

  const fetchReminders = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/payments/reminders?days=${daysFilter}`);
      setReminders(response.data);
    } catch (error) {
      toast.error('حدث خطأ في جلب التذكيرات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchReminders();
    }
  }, [isOpen, daysFilter]);

  const handleSendReminder = async (payment, method) => {
    try {
      // هنا يمكن إضافة API لإرسال التذكير
      toast.success(`تم إرسال تذكير ${method === 'sms' ? 'SMS' : 'بريد إلكتروني'} للسائق ${payment.driver_name}`);
    } catch (error) {
      toast.error('فشل إرسال التذكير');
    }
  };

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FiBell className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">تذكيرات الدفعات</h2>
                  <p className="text-orange-100 text-sm">متابعة الدفعات المستحقة والمتأخرة</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={fetchReminders}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                  title="تحديث"
                >
                  <FiRefreshCw className={loading ? 'animate-spin' : ''} />
                </button>
                <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                  <FiX className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-150px)]">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <FiRefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
              </div>
            ) : reminders ? (
              <div className="space-y-6">
                {/* ملخص */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                    <FiAlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-red-700">{reminders.summary.overdueCount}</p>
                    <p className="text-sm text-red-600">متأخرة</p>
                    <p className="text-xs text-red-500 mt-1">{formatCurrency(reminders.summary.overdueTotal)}</p>
                  </div>
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                    <FiClock className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-orange-700">{reminders.summary.todayCount}</p>
                    <p className="text-sm text-orange-600">مستحقة اليوم</p>
                    <p className="text-xs text-orange-500 mt-1">{formatCurrency(reminders.summary.todayTotal)}</p>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                    <FiCalendar className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-blue-700">{reminders.summary.upcomingCount}</p>
                    <p className="text-sm text-blue-600">قادمة</p>
                    <p className="text-xs text-blue-500 mt-1">{formatCurrency(reminders.summary.upcomingTotal)}</p>
                  </div>
                </div>

                {/* فلتر الأيام */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">عرض الدفعات القادمة خلال:</span>
                  <select
                    value={daysFilter}
                    onChange={(e) => setDaysFilter(parseInt(e.target.value))}
                    className="input-field w-32"
                  >
                    <option value="3">3 أيام</option>
                    <option value="7">أسبوع</option>
                    <option value="14">أسبوعين</option>
                    <option value="30">شهر</option>
                  </select>
                </div>

                {/* الدفعات المتأخرة */}
                <ReminderSection
                  title="الدفعات المتأخرة"
                  icon={FiAlertTriangle}
                  color="red"
                  payments={reminders.overdue}
                  expanded={expandedSection === 'overdue'}
                  onToggle={() => toggleSection('overdue')}
                  onSendReminder={handleSendReminder}
                  showDaysOverdue
                />

                {/* الدفعات المستحقة اليوم */}
                <ReminderSection
                  title="مستحقة اليوم"
                  icon={FiClock}
                  color="orange"
                  payments={reminders.todayDue}
                  expanded={expandedSection === 'today'}
                  onToggle={() => toggleSection('today')}
                  onSendReminder={handleSendReminder}
                />

                {/* الدفعات القادمة */}
                <ReminderSection
                  title="الدفعات القادمة"
                  icon={FiCalendar}
                  color="blue"
                  payments={reminders.upcoming}
                  expanded={expandedSection === 'upcoming'}
                  onToggle={() => toggleSection('upcoming')}
                  onSendReminder={handleSendReminder}
                  showDaysUntilDue
                />
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                لا توجد بيانات
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// مكون قسم التذكيرات
const ReminderSection = ({ 
  title, icon: Icon, color, payments, expanded, onToggle, 
  onSendReminder, showDaysOverdue, showDaysUntilDue 
}) => {
  const colorClasses = {
    red: 'bg-red-50 border-red-200 text-red-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
  };

  return (
    <div className={`border rounded-xl overflow-hidden ${colorClasses[color]}`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-white/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5" />
          <span className="font-bold">{title}</span>
          <span className="text-sm opacity-75">({payments?.length || 0})</span>
        </div>
        {expanded ? <FiChevronUp /> : <FiChevronDown />}
      </button>

      <AnimatePresence>
        {expanded && payments && payments.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t bg-white"
          >
            <div className="divide-y max-h-64 overflow-y-auto">
              {payments.map((payment) => (
                <div key={payment.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-800">{payment.driver_name}</p>
                        {showDaysOverdue && payment.days_overdue && (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                            متأخر {payment.days_overdue} يوم
                          </span>
                        )}
                        {showDaysUntilDue && payment.days_until_due !== undefined && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                            بعد {payment.days_until_due} يوم
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <FiDollarSign className="w-3 h-3" />
                          {formatCurrency(payment.amount)}
                        </span>
                        <span className="flex items-center gap-1">
                          <FiCalendar className="w-3 h-3" />
                          {payment.due_date}
                        </span>
                        {payment.vehicle_plate && (
                          <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                            {payment.vehicle_plate}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {payment.driver_phone && (
                        <button
                          onClick={() => onSendReminder(payment, 'sms')}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="إرسال SMS"
                        >
                          <FiMessageSquare className="w-4 h-4" />
                        </button>
                      )}
                      {payment.driver_email && (
                        <button
                          onClick={() => onSendReminder(payment, 'email')}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="إرسال بريد"
                        >
                          <FiMail className="w-4 h-4" />
                        </button>
                      )}
                      <a
                        href={`tel:${payment.driver_phone}`}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        title="اتصال"
                      >
                        <FiPhone className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {expanded && (!payments || payments.length === 0) && (
        <div className="p-4 text-center text-gray-500 bg-white border-t">
          <FiCheck className="w-8 h-8 mx-auto mb-2 text-green-500" />
          <p>لا توجد دفعات في هذه الفئة</p>
        </div>
      )}
    </div>
  );
};

export default PaymentReminders;
