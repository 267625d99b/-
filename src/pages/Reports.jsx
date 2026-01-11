import { useState, useEffect, useCallback } from 'react';
import { reportsAPI } from '../services/api';
import {
  FiFileText, FiDownload, FiPrinter, FiFilter, FiUsers, FiTruck,
  FiDollarSign, FiCreditCard, FiAward, FiBarChart2, FiTool, FiShield,
  FiClipboard, FiClock, FiCalendar, FiPlus, FiTrash2, FiEdit, FiPlay,
  FiSave, FiRefreshCw, FiX, FiServer, FiChevronDown, FiChevronUp, FiEye, FiDatabase
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { exportToExcel, exportToPDF, exportToCSV, exportToJSON } from '../utils/exportUtils';
import { printCustomReport } from '../utils/customPrint';
import ReportCustomizer from '../components/Reports/ReportCustomizer';
import WordExportModal from '../components/Reports/WordExportModal';
import AdvancedReportDesigner from '../components/Reports/AdvancedReportDesigner';
import { formatNumber, formatCurrency, translateColumn, translateStatus, formatDateShort } from '../utils/formatters';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('reports');
  const [selectedReport, setSelectedReport] = useState('drivers');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [showExportOptions, setShowExportOptions] = useState(true);
  
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isWordModalOpen, setIsWordModalOpen] = useState(false);
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const [reportData, setReportData] = useState([]);
  const [reportStats, setReportStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scheduledReports, setScheduledReports] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [reportHistory, setReportHistory] = useState([]);
  const [editingSchedule, setEditingSchedule] = useState(null);

  const reportTypes = [
    { id: 'drivers', label: 'السائقين', icon: FiUsers, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50' },
    { id: 'vehicles', label: 'المركبات', icon: FiTruck, color: 'from-green-500 to-green-600', bg: 'bg-green-50' },
    { id: 'payments', label: 'المدفوعات', icon: FiDollarSign, color: 'from-purple-500 to-purple-600', bg: 'bg-purple-50' },
    { id: 'debts', label: 'الديون', icon: FiCreditCard, color: 'from-orange-500 to-orange-600', bg: 'bg-orange-50' },
    { id: 'ownership', label: 'التمليك', icon: FiAward, color: 'from-indigo-500 to-indigo-600', bg: 'bg-indigo-50' },
    { id: 'maintenance', label: 'الصيانة', icon: FiTool, color: 'from-yellow-500 to-yellow-600', bg: 'bg-yellow-50' },
    { id: 'insurance', label: 'التأمين', icon: FiShield, color: 'from-cyan-500 to-cyan-600', bg: 'bg-cyan-50' },
    { id: 'licenses', label: 'الرخص', icon: FiClipboard, color: 'from-pink-500 to-pink-600', bg: 'bg-pink-50' },
    { id: 'expenses', label: 'المصروفات', icon: FiDollarSign, color: 'from-red-500 to-red-600', bg: 'bg-red-50' },
    { id: 'summary', label: 'شامل', icon: FiBarChart2, color: 'from-gray-600 to-gray-700', bg: 'bg-gray-50' }
  ];

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { include_stats: 'true' };
      if (filterStatus && filterStatus !== 'all') params.status = filterStatus;
      if (dateFrom) params.from_date = dateFrom;
      if (dateTo) params.to_date = dateTo;

      const apiMap = {
        drivers: reportsAPI.getDriversReport, vehicles: reportsAPI.getVehiclesReport,
        payments: reportsAPI.getPaymentsReport, debts: reportsAPI.getDebtsReport,
        ownership: reportsAPI.getOwnershipReport, maintenance: reportsAPI.getMaintenanceReport,
        insurance: reportsAPI.getInsuranceReport, licenses: reportsAPI.getLicensesReport,
        expenses: reportsAPI.getExpensesReport, summary: reportsAPI.getSummaryReport
      };

      const response = await apiMap[selectedReport](params);

      if (selectedReport === 'summary') {
        const s = response.data;
        setReportData([
          { البند: 'السائقين', الإجمالي: s.drivers?.total || 0, نشط: s.drivers?.active || 0 },
          { البند: 'المركبات', الإجمالي: s.vehicles?.total || 0, متاح: s.vehicles?.available || 0 },
          { البند: 'المدفوعات', الإجمالي: formatCurrency(s.payments?.total_amount || 0), مدفوع: formatCurrency(s.payments?.paid || 0) },
          { البند: 'الديون', الإجمالي: formatCurrency(s.debts?.total_debt || 0), مسدد: formatCurrency(s.debts?.paid || 0) },
          { البند: 'التمليك', الإجمالي: formatCurrency(s.ownership?.total_value || 0), مسدد: formatCurrency(s.ownership?.paid || 0) },
          { البند: 'الصيانة', العدد: s.maintenance?.total || 0, التكلفة: formatCurrency(s.maintenance?.total_cost || 0) },
          { البند: 'التأمين', العدد: s.insurance?.total || 0, ساري: s.insurance?.active || 0 },
          { البند: 'المصروفات', العدد: s.expenses?.total || 0, المبلغ: formatCurrency(s.expenses?.total_amount || 0) }
        ]);
        setReportStats(s);
      } else {
        setReportData(response.data?.data || []);
        setReportStats(response.data?.stats || null);
      }
    } catch (error) {
      console.error('خطأ:', error);
      toast.error('خطأ في جلب البيانات');
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedReport, filterStatus, dateFrom, dateTo]);

  useEffect(() => { fetchReportData(); }, [fetchReportData]);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (activeTab === 'scheduled') {
          const res = await reportsAPI.getScheduled();
          setScheduledReports(res.data || []);
        }
        if (activeTab === 'templates') {
          const res = await reportsAPI.getTemplates();
          setTemplates(res.data || []);
        }
        if (activeTab === 'history') {
          const res = await reportsAPI.getHistory({ limit: 50 });
          setReportHistory(res.data || []);
        }
      } catch (e) { console.error(e); }
    };
    fetchData();
  }, [activeTab]);

  const getExportData = () => {
    if (selectedReport === 'summary') return reportData;
    return reportData.map(item => {
      const exp = {};
      Object.keys(item).forEach(key => {
        if (!key.includes('_id') && key !== 'id' && !key.includes('created_at')) {
          exp[key.replace(/_/g, ' ')] = item[key] ?? '-';
        }
      });
      return exp;
    });
  };

  const getReportTitle = () => reportTypes.find(r => r.id === selectedReport)?.label || 'تقرير';

  const handleExport = (format) => {
    const data = getExportData();
    if (!data.length) { toast.error('لا توجد بيانات'); return; }
    const title = `تقرير ${getReportTitle()}`;
    if (format === 'pdf') exportToPDF(data, title, title);
    else if (format === 'excel') exportToExcel(data, title);
    else if (format === 'csv') exportToCSV(data, title);
    else if (format === 'json') exportToJSON(data, title);
    else if (format === 'print') {
      const cols = Object.keys(data[0]).map(k => ({ key: k, label: k }));
      printCustomReport(data, cols, title);
    }
    else if (format === 'word') { setIsWordModalOpen(true); return; }
    toast.success('تم التصدير');
  };

  const handleServerExport = async (format) => {
    if (selectedReport === 'summary') { toast.error('غير متاح'); return; }
    try {
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (dateFrom) params.from_date = dateFrom;
      if (dateTo) params.to_date = dateTo;
      if (format === 'pdf') {
        const query = new URLSearchParams(params).toString();
        window.open(`http://localhost:5000/api/reports/export/pdf/${selectedReport}${query ? '?' + query : ''}`, '_blank');
      } else {
        await reportsAPI.downloadExport(selectedReport, format, params);
      }
      toast.success('تم');
    } catch (e) { toast.error('خطأ'); }
  };

  const currentReport = reportTypes.find(r => r.id === selectedReport);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${currentReport?.color} shadow-lg`}>
            <FiFileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">التقارير</h1>
            <p className="text-sm text-gray-500">إنشاء وتصدير التقارير</p>
          </div>
        </div>
        <button onClick={() => setIsDesignerOpen(true)} className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg text-sm font-medium hover:opacity-90 flex items-center gap-2">
          <FiFileText className="w-4 h-4" /> مصمم التقارير
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="flex border-b">
          {[
            { id: 'reports', label: 'إنشاء تقرير', icon: FiFileText },
            { id: 'scheduled', label: 'المجدولة', icon: FiClock },
            { id: 'templates', label: 'القوالب', icon: FiSave },
            { id: 'history', label: 'السجل', icon: FiCalendar }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-all ${activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700'}`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>

        {/* Reports Tab Content */}
        {activeTab === 'reports' && (
          <div className="p-4 space-y-4">
            {/* Report Types */}
            <div className="grid grid-cols-5 gap-2">
              {reportTypes.map(report => (
                <button key={report.id} onClick={() => setSelectedReport(report.id)}
                  className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${selectedReport === report.id ? `border-transparent bg-gradient-to-br ${report.color} text-white shadow-lg` : `border-gray-200 hover:border-gray-300 ${report.bg}`}`}>
                  <report.icon className={`w-5 h-5 ${selectedReport === report.id ? 'text-white' : 'text-gray-600'}`} />
                  <span className={`text-xs font-medium ${selectedReport === report.id ? 'text-white' : 'text-gray-700'}`}>{report.label}</span>
                </button>
              ))}
            </div>

            {/* Filters */}
            <div className="border rounded-xl overflow-hidden">
              <button onClick={() => setShowFilters(!showFilters)} className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100">
                <span className="flex items-center gap-2 text-sm font-medium text-gray-700"><FiFilter className="w-4 h-4" /> التصفية</span>
                {showFilters ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
              </button>
              {showFilters && (
                <div className="p-4 grid grid-cols-4 gap-4 border-t">
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" placeholder="من" />
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" placeholder="إلى" />
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
                    <option value="all">الكل</option>
                    <option value="active">نشط</option>
                    <option value="inactive">غير نشط</option>
                    <option value="pending">معلق</option>
                    <option value="paid">مدفوع</option>
                  </select>
                  <button onClick={fetchReportData} disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm flex items-center justify-center gap-2">
                    <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> تحديث
                  </button>
                </div>
              )}
            </div>

            {/* Stats */}
            {reportStats && selectedReport !== 'summary' && (
              <div className="grid grid-cols-6 gap-2">
                {Object.entries(reportStats).filter(([_, v]) => typeof v !== 'object').slice(0, 6).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 rounded-xl p-3 text-center border">
                    <p className="text-xs text-gray-500">{key.replace(/_/g, ' ')}</p>
                    <p className="text-lg font-bold text-gray-800">{typeof value === 'number' ? formatNumber(Math.round(value)) : value}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Export */}
            <div className="border rounded-xl overflow-hidden">
              <button onClick={() => setShowExportOptions(!showExportOptions)} className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 hover:bg-blue-100">
                <span className="flex items-center gap-2 text-sm font-medium text-blue-700"><FiDownload className="w-4 h-4" /> تصدير ({reportData.length} سجل)</span>
                {showExportOptions ? <FiChevronUp className="w-4 h-4 text-blue-600" /> : <FiChevronDown className="w-4 h-4 text-blue-600" />}
              </button>
              {showExportOptions && (
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-6 gap-2">
                    <button onClick={() => handleExport('pdf')} className="bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDownload className="w-4 h-4" /> PDF</button>
                    <button onClick={() => handleExport('word')} className="bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDownload className="w-4 h-4" /> Word</button>
                    <button onClick={() => handleExport('excel')} className="bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDownload className="w-4 h-4" /> Excel</button>
                    <button onClick={() => handleExport('csv')} className="bg-cyan-500 hover:bg-cyan-600 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDownload className="w-4 h-4" /> CSV</button>
                    <button onClick={() => handleExport('json')} className="bg-purple-500 hover:bg-purple-600 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDownload className="w-4 h-4" /> JSON</button>
                    <button onClick={() => handleExport('print')} className="bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiPrinter className="w-4 h-4" /> طباعة</button>
                  </div>
                  {selectedReport !== 'summary' && (
                    <div className="pt-2 border-t">
                      <p className="text-xs text-gray-500 mb-2 flex items-center gap-1"><FiServer className="w-3 h-3" /> تصدير من السيرفر</p>
                      <div className="grid grid-cols-4 gap-2">
                        <button onClick={() => handleServerExport('pdf')} className="bg-red-400 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDatabase className="w-4 h-4" /> PDF</button>
                        <button onClick={() => handleServerExport('excel')} className="bg-green-400 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDatabase className="w-4 h-4" /> Excel</button>
                        <button onClick={() => handleServerExport('csv')} className="bg-cyan-400 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDatabase className="w-4 h-4" /> CSV</button>
                        <button onClick={() => handleServerExport('json')} className="bg-purple-400 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"><FiDatabase className="w-4 h-4" /> JSON</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Data Table */}
            <div className="border rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2"><FiEye className="w-4 h-4" /> معاينة</h3>
                <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-full border">{reportData.length} سجل</span>
              </div>
              <div className="max-h-72 overflow-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-12"><FiRefreshCw className="w-8 h-8 text-blue-500 animate-spin" /></div>
                ) : reportData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400"><FiFileText className="w-12 h-12 mb-2" /><p>لا توجد بيانات</p></div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>{Object.keys(reportData[0]).slice(0, 7).map(key => (<th key={key} className="px-3 py-2 text-right font-medium text-gray-600 border-b">{translateColumn(key)}</th>))}</tr>
                    </thead>
                    <tbody className="divide-y">
                      {reportData.slice(0, 10).map((row, i) => (<tr key={i} className="hover:bg-blue-50/50">{Object.entries(row).slice(0, 7).map(([key, val], j) => {
                        let displayVal = val ?? '-';
                        // تعريب التواريخ
                        if (key.includes('date') || key.includes('expiry') || key === 'created_at') {
                          displayVal = formatDateShort(val);
                        }
                        // تعريب الحالات
                        else if (key === 'status' || key === 'payment_type') {
                          displayVal = translateStatus(val);
                        }
                        // تنسيق المبالغ
                        else if (key.includes('amount') || key === 'cost') {
                          displayVal = formatCurrency(val, false);
                        }
                        return <td key={j} className="px-3 py-2 text-gray-700">{displayVal}</td>;
                      })}</tr>))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Scheduled Tab */}
        {activeTab === 'scheduled' && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">التقارير المجدولة</h3>
              <button onClick={() => { setEditingSchedule(null); setIsScheduleModalOpen(true); }} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm flex items-center gap-2"><FiPlus className="w-4 h-4" /> إضافة</button>
            </div>
            {scheduledReports.length === 0 ? (
              <div className="text-center py-12 text-gray-400"><FiClock className="w-12 h-12 mx-auto mb-2" /><p>لا توجد تقارير مجدولة</p></div>
            ) : (
              <div className="space-y-2">
                {scheduledReports.map(r => (
                  <div key={r.id} className="flex items-center justify-between p-4 border rounded-xl hover:bg-gray-50">
                    <div>
                      <h4 className="font-medium">{r.name}</h4>
                      <p className="text-sm text-gray-500">{reportTypes.find(t => t.id === r.report_type)?.label} • {r.schedule_type === 'daily' ? 'يومي' : r.schedule_type === 'weekly' ? 'أسبوعي' : 'شهري'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{r.is_active ? 'نشط' : 'متوقف'}</span>
                      <button onClick={async () => { await reportsAPI.runScheduled(r.id); toast.success('تم'); }} className="p-2 text-green-600 hover:bg-green-50 rounded-lg"><FiPlay className="w-4 h-4" /></button>
                      <button onClick={() => { setEditingSchedule(r); setIsScheduleModalOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><FiEdit className="w-4 h-4" /></button>
                      <button onClick={async () => { if(confirm('حذف؟')) { await reportsAPI.deleteScheduled(r.id); toast.success('تم'); const res = await reportsAPI.getScheduled(); setScheduledReports(res.data || []); }}} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><FiTrash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">القوالب المحفوظة</h3>
              <button onClick={() => setIsTemplateModalOpen(true)} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm flex items-center gap-2"><FiPlus className="w-4 h-4" /> حفظ قالب</button>
            </div>
            {templates.length === 0 ? (
              <div className="text-center py-12 text-gray-400"><FiSave className="w-12 h-12 mx-auto mb-2" /><p>لا توجد قوالب</p></div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {templates.map(t => (
                  <div key={t.id} className="p-4 border rounded-xl hover:shadow-md">
                    <h4 className="font-medium">{t.name}</h4>
                    <p className="text-sm text-gray-500 mt-1">{t.description || 'بدون وصف'}</p>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => { setSelectedReport(t.report_type); setActiveTab('reports'); toast.success('تم'); }} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm">استخدام</button>
                      <button onClick={async () => { if(confirm('حذف؟')) { await reportsAPI.deleteTemplate(t.id); toast.success('تم'); const res = await reportsAPI.getTemplates(); setTemplates(res.data || []); }}} className="p-2 text-red-600 hover:bg-red-50 rounded-lg border"><FiTrash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="p-4">
            <h3 className="font-semibold mb-4">سجل التقارير</h3>
            {reportHistory.length === 0 ? (
              <div className="text-center py-12 text-gray-400"><FiCalendar className="w-12 h-12 mx-auto mb-2" /><p>لا يوجد سجل</p></div>
            ) : (
              <div className="overflow-auto max-h-80">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">التقرير</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">النوع</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">السجلات</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">الصيغة</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {reportHistory.map(h => (
                      <tr key={h.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2">{h.report_name}</td>
                        <td className="px-3 py-2 text-gray-500">{reportTypes.find(r => r.id === h.report_type)?.label}</td>
                        <td className="px-3 py-2">{h.record_count}</td>
                        <td className="px-3 py-2"><span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs uppercase">{h.export_format}</span></td>
                        <td className="px-3 py-2 text-gray-500">{new Date(h.created_at).toLocaleString('ar-SA')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {isScheduleModalOpen && <ScheduleModal isOpen={isScheduleModalOpen} onClose={() => { setIsScheduleModalOpen(false); setEditingSchedule(null); }} onSave={async (data) => { try { if (editingSchedule) await reportsAPI.updateScheduled(editingSchedule.id, data); else await reportsAPI.createScheduled(data); toast.success('تم'); const res = await reportsAPI.getScheduled(); setScheduledReports(res.data || []); setIsScheduleModalOpen(false); } catch (e) { toast.error('خطأ'); }}} editData={editingSchedule} reportTypes={reportTypes} currentReport={selectedReport} />}
      {isTemplateModalOpen && <TemplateModal isOpen={isTemplateModalOpen} onClose={() => setIsTemplateModalOpen(false)} onSave={async (data) => { try { await reportsAPI.createTemplate({ ...data, report_type: selectedReport, filters: { status: filterStatus } }); toast.success('تم'); const res = await reportsAPI.getTemplates(); setTemplates(res.data || []); setIsTemplateModalOpen(false); } catch (e) { toast.error('خطأ'); }}} />}
      <ReportCustomizer isOpen={isCustomizerOpen} onClose={() => setIsCustomizerOpen(false)} onSave={() => toast.success('تم')} />
      <WordExportModal isOpen={isWordModalOpen} onClose={() => setIsWordModalOpen(false)} data={getExportData()} title={`تقرير ${getReportTitle()}`} filename={`تقرير_${getReportTitle()}`} />
      <AdvancedReportDesigner isOpen={isDesignerOpen} onClose={() => setIsDesignerOpen(false)} />
    </div>
  );
};

const ScheduleModal = ({ isOpen, onClose, onSave, editData, reportTypes, currentReport }) => {
  const [form, setForm] = useState({ name: editData?.name || '', report_type: editData?.report_type || currentReport, schedule_type: editData?.schedule_type || 'daily', schedule_time: editData?.schedule_time || '08:00', schedule_day: editData?.schedule_day || 0, schedule_date: editData?.schedule_date || 1, recipients: editData?.recipients || [], export_format: editData?.export_format || 'pdf', is_active: editData?.is_active ?? true });
  const [newR, setNewR] = useState('');
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between"><h2 className="text-lg font-bold">{editData ? 'تعديل' : 'إنشاء'} تقرير مجدول</h2><button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5" /></button></div>
        <div className="p-4 space-y-4">
          <div><label className="block text-sm font-medium mb-1">الاسم</label><input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium mb-1">النوع</label><select value={form.report_type} onChange={e => setForm({...form, report_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">{reportTypes.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
            <div><label className="block text-sm font-medium mb-1">الصيغة</label><select value={form.export_format} onChange={e => setForm({...form, export_format: e.target.value})} className="w-full px-3 py-2 border rounded-lg"><option value="pdf">PDF</option><option value="excel">Excel</option><option value="csv">CSV</option></select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium mb-1">التكرار</label><select value={form.schedule_type} onChange={e => setForm({...form, schedule_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg"><option value="daily">يومي</option><option value="weekly">أسبوعي</option><option value="monthly">شهري</option></select></div>
            <div><label className="block text-sm font-medium mb-1">الوقت</label><input type="time" value={form.schedule_time} onChange={e => setForm({...form, schedule_time: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          {form.schedule_type === 'weekly' && <div><label className="block text-sm font-medium mb-1">اليوم</label><select value={form.schedule_day} onChange={e => setForm({...form, schedule_day: parseInt(e.target.value)})} className="w-full px-3 py-2 border rounded-lg">{['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map((d,i) => <option key={i} value={i}>{d}</option>)}</select></div>}
          {form.schedule_type === 'monthly' && <div><label className="block text-sm font-medium mb-1">يوم الشهر</label><input type="number" min="1" max="28" value={form.schedule_date} onChange={e => setForm({...form, schedule_date: parseInt(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>}
          <div><label className="block text-sm font-medium mb-1">المستلمين</label><div className="flex gap-2 mb-2"><input type="text" value={newR} onChange={e => setNewR(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg" placeholder="بريد أو رقم" /><button onClick={() => { if(newR) { setForm({...form, recipients: [...form.recipients, newR]}); setNewR(''); }}} className="px-4 py-2 bg-blue-600 text-white rounded-lg">+</button></div><div className="flex flex-wrap gap-2">{form.recipients.map((r,i) => <span key={i} className="px-2 py-1 bg-gray-100 rounded-full text-sm flex items-center gap-1">{r}<button onClick={() => setForm({...form, recipients: form.recipients.filter((_,idx) => idx !== i)})} className="text-red-500"><FiX className="w-3 h-3" /></button></span>)}</div></div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="w-4 h-4 rounded" /><span className="text-sm">نشط</span></label>
        </div>
        <div className="p-4 border-t flex justify-end gap-2"><button onClick={onClose} className="px-4 py-2 border rounded-lg">إلغاء</button><button onClick={() => onSave(form)} disabled={!form.name} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">حفظ</button></div>
      </div>
    </div>
  );
};

const TemplateModal = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md">
        <div className="p-4 border-b flex items-center justify-between"><h2 className="text-lg font-bold">حفظ قالب</h2><button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg"><FiX className="w-5 h-5" /></button></div>
        <div className="p-4 space-y-4">
          <div><label className="block text-sm font-medium mb-1">الاسم</label><input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
          <div><label className="block text-sm font-medium mb-1">الوصف</label><textarea value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 border rounded-lg" rows={2} /></div>
        </div>
        <div className="p-4 border-t flex justify-end gap-2"><button onClick={onClose} className="px-4 py-2 border rounded-lg">إلغاء</button><button onClick={() => onSave({ name, description: desc })} disabled={!name} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">حفظ</button></div>
      </div>
    </div>
  );
};

export default Reports;
