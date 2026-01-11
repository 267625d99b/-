import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiX, FiPrinter, FiDownload, FiUser, FiTruck, FiDollarSign,
  FiCalendar, FiAlertTriangle, FiCheckCircle, FiClock, FiFileText,
  FiRefreshCw, FiPhone, FiMail, FiMapPin
} from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/formatters';

const DriverReportModal = ({ isOpen, onClose, driverId, driverName }) => {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: ''
  });
  const printRef = useRef();

  const fetchReport = async () => {
    if (!driverId) return;
    setLoading(true);
    try {
      let url = `/payments/driver-report/${driverId}`;
      if (dateRange.start_date && dateRange.end_date) {
        url += `?start_date=${dateRange.start_date}&end_date=${dateRange.end_date}`;
      }
      const response = await api.get(url);
      setReport(response.data);
    } catch (error) {
      toast.error('حدث خطأ في جلب التقرير');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && driverId) {
      fetchReport();
    }
  }, [isOpen, driverId]);

  const handlePrint = () => {
    const printContent = printRef.current;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>تقرير السائق - ${report?.driver?.name}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 20px; direction: rtl; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
            .section { margin-bottom: 30px; }
            .section-title { font-size: 18px; font-weight: bold; border-bottom: 1px solid #ddd; padding-bottom: 10px; margin-bottom: 15px; }
            .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
            .stat-card { background: #f5f5f5; padding: 15px; border-radius: 8px; text-align: center; }
            .stat-value { font-size: 24px; font-weight: bold; color: #333; }
            .stat-label { font-size: 12px; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
            th { background: #f5f5f5; }
            .status-paid { color: green; }
            .status-pending { color: orange; }
            .status-overdue { color: red; }
            .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
            @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <div class="footer">
            تم إنشاء التقرير في: ${new Date().toLocaleString('ar-SA')}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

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
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FiFileText className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">تقرير مفصل للسائق</h2>
                  <p className="text-purple-100 text-sm">{driverName || report?.driver?.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  disabled={loading || !report}
                  className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors disabled:opacity-50"
                >
                  <FiPrinter /> طباعة
                </button>
                <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                  <FiX className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* فلتر التاريخ */}
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-purple-100">من:</label>
                <input
                  type="date"
                  value={dateRange.start_date}
                  onChange={(e) => setDateRange({ ...dateRange, start_date: e.target.value })}
                  className="px-3 py-1.5 rounded-lg bg-white/20 text-white border-0 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-purple-100">إلى:</label>
                <input
                  type="date"
                  value={dateRange.end_date}
                  onChange={(e) => setDateRange({ ...dateRange, end_date: e.target.value })}
                  className="px-3 py-1.5 rounded-lg bg-white/20 text-white border-0 text-sm"
                />
              </div>
              <button
                onClick={fetchReport}
                className="flex items-center gap-2 px-4 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-sm"
              >
                <FiRefreshCw className={loading ? 'animate-spin' : ''} /> تحديث
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(95vh-200px)]" ref={printRef}>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <FiRefreshCw className="w-10 h-10 text-gray-400 animate-spin" />
              </div>
            ) : report ? (
              <div className="space-y-8">
                {/* معلومات السائق */}
                <div className="header">
                  <h1 className="text-2xl font-bold text-gray-800 mb-4">تقرير السائق: {report.driver.name}</h1>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FiPhone className="text-blue-500" />
                      <span>{report.driver.phone || 'غير محدد'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <FiMail className="text-blue-500" />
                      <span>{report.driver.email || 'غير محدد'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <FiTruck className="text-blue-500" />
                      <span>{report.driver.plate_number || 'لا توجد مركبة'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <FiMapPin className="text-blue-500" />
                      <span>{report.driver.city || 'غير محدد'}</span>
                    </div>
                  </div>
                </div>

                {/* إحصائيات المدفوعات */}
                <div className="section">
                  <h3 className="section-title text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                    <FiDollarSign className="inline ml-2" />
                    إحصائيات المدفوعات
                  </h3>
                  <div className="stats-grid grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="stat-card bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                      <p className="stat-value text-2xl font-bold text-blue-700">
                        {report.paymentStats.total_payments}
                      </p>
                      <p className="stat-label text-sm text-blue-600">إجمالي الدفعات</p>
                    </div>
                    <div className="stat-card bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                      <p className="stat-value text-2xl font-bold text-green-700">
                        {formatCurrency(report.paymentStats.paid_amount)}
                      </p>
                      <p className="stat-label text-sm text-green-600">المدفوع ({report.paymentStats.paid_count})</p>
                    </div>
                    <div className="stat-card bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                      <p className="stat-value text-2xl font-bold text-orange-700">
                        {formatCurrency(report.paymentStats.pending_amount)}
                      </p>
                      <p className="stat-label text-sm text-orange-600">المعلق ({report.paymentStats.pending_count})</p>
                    </div>
                    <div className="stat-card bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                      <p className="stat-value text-2xl font-bold text-red-700">
                        {formatCurrency(report.paymentStats.overdue_amount)}
                      </p>
                      <p className="stat-label text-sm text-red-600">المتأخر ({report.paymentStats.overdue_count})</p>
                    </div>
                  </div>
                </div>

                {/* الرسوم البيانية */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
                  {/* رسم بياني دائري */}
                  <div className="bg-gray-50 rounded-xl p-4">
                    <h4 className="font-bold text-gray-700 mb-4">توزيع المدفوعات</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'مدفوع', value: parseFloat(report.paymentStats.paid_amount) || 0 },
                            { name: 'معلق', value: parseFloat(report.paymentStats.pending_amount) || 0 },
                            { name: 'متأخر', value: parseFloat(report.paymentStats.overdue_amount) || 0 },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {COLORS.map((color, index) => (
                            <Cell key={`cell-${index}`} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* رسم بياني شهري */}
                  {report.monthlyStats && report.monthlyStats.length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h4 className="font-bold text-gray-700 mb-4">الأداء الشهري</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={report.monthlyStats.slice(-6)}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip formatter={(value) => formatCurrency(value)} />
                          <Bar dataKey="paid" name="مدفوع" fill="#10b981" />
                          <Bar dataKey="total" name="إجمالي" fill="#3b82f6" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* الديون */}
                {report.debts && report.debts.length > 0 && (
                  <div className="section">
                    <h3 className="section-title text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                      <FiAlertTriangle className="inline ml-2 text-red-500" />
                      الديون
                    </h3>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-red-700">{formatCurrency(report.debtStats.total)}</p>
                        <p className="text-sm text-red-600">إجمالي الديون</p>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-green-700">{formatCurrency(report.debtStats.paid)}</p>
                        <p className="text-sm text-green-600">المسدد</p>
                      </div>
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-orange-700">{formatCurrency(report.debtStats.remaining)}</p>
                        <p className="text-sm text-orange-600">المتبقي</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* الحوادث والمخالفات */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {report.accidents && report.accidents.length > 0 && (
                    <div className="section">
                      <h3 className="section-title text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                        الحوادث ({report.accidents.length})
                      </h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {report.accidents.map((accident, idx) => (
                          <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-red-800">{accident.description || 'حادث'}</p>
                            <p className="text-red-600 text-xs">{formatDate(accident.accident_date)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {report.violations && report.violations.length > 0 && (
                    <div className="section">
                      <h3 className="section-title text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                        المخالفات ({report.violations.length})
                      </h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {report.violations.map((violation, idx) => (
                          <div key={idx} className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-orange-800">{violation.violation_type}</p>
                            <p className="text-orange-600 text-xs">
                              {formatCurrency(violation.fine_amount)} - {formatDate(violation.violation_date)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* جدول المدفوعات */}
                <div className="section">
                  <h3 className="section-title text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                    سجل المدفوعات ({report.payments.length})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-4 py-3 text-right">#</th>
                          <th className="px-4 py-3 text-right">المبلغ</th>
                          <th className="px-4 py-3 text-right">الخطة</th>
                          <th className="px-4 py-3 text-right">تاريخ الاستحقاق</th>
                          <th className="px-4 py-3 text-right">تاريخ الدفع</th>
                          <th className="px-4 py-3 text-right">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {report.payments.slice(0, 20).map((payment, idx) => (
                          <tr key={payment.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">{idx + 1}</td>
                            <td className="px-4 py-3 font-bold">{formatCurrency(payment.amount)}</td>
                            <td className="px-4 py-3">
                              {payment.plan === 'daily' ? 'يومي' : 
                               payment.plan === 'weekly' ? 'أسبوعي' : 
                               payment.plan === 'monthly' ? 'شهري' : 'سنوي'}
                            </td>
                            <td className="px-4 py-3">{payment.due_date}</td>
                            <td className="px-4 py-3">{payment.paid_date || '-'}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                payment.status === 'paid' ? 'bg-green-100 text-green-700' :
                                payment.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                              }`}>
                                {payment.status === 'paid' ? 'مدفوع' : 
                                 payment.status === 'pending' ? 'معلق' : 'متأخر'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {report.payments.length > 20 && (
                      <p className="text-center text-gray-500 text-sm mt-2">
                        يتم عرض أول 20 سجل من أصل {report.payments.length}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500">
                لا توجد بيانات للعرض
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DriverReportModal;
