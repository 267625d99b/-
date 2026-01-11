import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchDrivers } from '../../store/slices/driversSlice';
import { fetchVehicles } from '../../store/slices/vehiclesSlice';
import { fetchPayments } from '../../store/slices/paymentsSlice';
import { fetchDebts } from '../../store/slices/debtsSlice';
import { fetchExpenses } from '../../store/slices/expensesSlice';
import { fetchMaintenance } from '../../store/slices/maintenanceSlice';
import { fetchInsurances } from '../../store/slices/insuranceSlice';
import { fetchLicenses } from '../../store/slices/licensesSlice';
import {
  FiFileText, FiX, FiDownload, FiImage, FiType, FiGrid, FiTrash2, FiSettings, 
  FiEye, FiSave, FiCopy, FiRefreshCw, FiAlignLeft, FiAlignCenter, FiAlignRight, 
  FiList, FiSquare, FiDollarSign, FiTruck, FiUsers, FiTool, FiCheckSquare,
  FiChevronUp, FiChevronDown, FiEdit2, FiLayers, FiPrinter, FiShare2,
  FiBarChart2, FiPieChart, FiActivity, FiCalendar, FiMapPin, FiPhone,
  FiMail, FiGlobe, FiHash, FiPercent, FiClock, FiFilter, FiSearch,
  FiZoomIn, FiZoomOut, FiMaximize2, FiMinimize2, FiRotateCw, FiCode
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, AlignmentType, BorderStyle, WidthType, Header, Footer, 
  PageNumber, PageBreak, TableOfContents, SectionType
} from 'docx';
import { saveAs } from 'file-saver';

// ==================== القوالب المتقدمة ====================
const ADVANCED_TEMPLATES = {
  blank: { 
    name: '📄 صفحة فارغة', 
    category: 'basic',
    elements: [], 
    description: 'ابدأ تصميمك من الصفر' 
  },
  letterhead: {
    name: '📝 ورقة رسمية',
    category: 'official',
    description: 'ورقة رسمية مع ترويسة كاملة',
    elements: [
      { type: 'letterhead', id: 1 },
      { type: 'spacer', id: 2, height: 30 },
      { type: 'text', id: 3, content: 'السيد / السادة المحترمين', fontSize: 16, bold: true, align: 'right' },
      { type: 'text', id: 4, content: 'السلام عليكم ورحمة الله وبركاته،', fontSize: 14, align: 'right' },
      { type: 'spacer', id: 5, height: 20 },
      { type: 'text', id: 6, content: 'نص الخطاب هنا...', fontSize: 14, align: 'right' },
      { type: 'spacer', id: 7, height: 40 },
      { type: 'text', id: 8, content: 'وتفضلوا بقبول فائق الاحترام والتقدير،', fontSize: 14, align: 'right' },
      { type: 'signature', id: 9, name: 'المدير العام', title: '', showLine: true, position: 'left' }
    ]
  },
  invoice: {
    name: '🧾 فاتورة',
    category: 'financial',
    description: 'فاتورة احترافية',
    elements: [
      { type: 'invoiceHeader', id: 1 },
      { type: 'invoiceDetails', id: 2 },
      { type: 'table', id: 3, dataSource: 'custom', customData: true },
      { type: 'invoiceTotal', id: 4 },
      { type: 'invoiceFooter', id: 5 }
    ]
  },
  certificate: {
    name: '🏆 شهادة',
    category: 'official',
    description: 'شهادة تقدير أو إنجاز',
    elements: [
      { type: 'certificateBorder', id: 1 },
      { type: 'header', id: 2, content: 'شهادة تقدير', fontSize: 36, bold: true, align: 'center', color: '#b45309' },
      { type: 'spacer', id: 3, height: 30 },
      { type: 'text', id: 4, content: 'تشهد إدارة الشركة بأن', fontSize: 18, align: 'center' },
      { type: 'certificateName', id: 5, name: 'اسم المستلم' },
      { type: 'text', id: 6, content: 'قد أتم بنجاح...', fontSize: 16, align: 'center' },
      { type: 'spacer', id: 7, height: 40 },
      { type: 'date', id: 8, align: 'center', format: 'full' },
      { type: 'signature', id: 9, name: 'المدير العام', showLine: true, position: 'center' }
    ]
  },
  driversReport: {
    name: '👥 تقرير السائقين الشامل',
    category: 'reports',
    description: 'تقرير مفصل عن جميع السائقين',
    elements: [
      { type: 'companyInfo', id: 1 },
      { type: 'header', id: 2, content: 'تقرير السائقين الشامل', fontSize: 28, bold: true, align: 'center', color: '#1e40af' },
      { type: 'reportMeta', id: 3 },
      { type: 'divider', id: 4, color: '#3b82f6', thickness: 2 },
      { type: 'statsCards', id: 5, stats: ['drivers', 'activeDrivers', 'vehicles'] },
      { type: 'spacer', id: 6, height: 20 },
      { type: 'sectionTitle', id: 7, content: 'قائمة السائقين' },
      { type: 'table', id: 8, dataSource: 'drivers_full', headerBg: '#1e40af' },
      { type: 'pageBreak', id: 9 },
      { type: 'sectionTitle', id: 10, content: 'إحصائيات الأداء' },
      { type: 'chart', id: 11, chartType: 'driverStatus' },
      { type: 'spacer', id: 12, height: 30 },
      { type: 'signature', id: 13, name: 'مدير الموارد البشرية', title: 'قسم شؤون السائقين' }
    ]
  },
  financialReport: {
    name: '💰 التقرير المالي',
    category: 'reports',
    description: 'تقرير مالي شامل',
    elements: [
      { type: 'companyInfo', id: 1 },
      { type: 'header', id: 2, content: 'التقرير المالي الشهري', fontSize: 28, bold: true, align: 'center', color: '#059669' },
      { type: 'reportMeta', id: 3 },
      { type: 'divider', id: 4 },
      { type: 'financialSummary', id: 5 },
      { type: 'spacer', id: 6, height: 20 },
      { type: 'sectionTitle', id: 7, content: 'تفاصيل المدفوعات' },
      { type: 'table', id: 8, dataSource: 'payments', headerBg: '#059669' },
      { type: 'sectionTitle', id: 9, content: 'المصروفات' },
      { type: 'table', id: 10, dataSource: 'expenses', headerBg: '#dc2626' },
      { type: 'signature', id: 11, name: 'المدير المالي', title: 'القسم المالي' }
    ]
  },
  maintenanceReport: {
    name: '🔧 تقرير الصيانة',
    category: 'reports',
    description: 'تقرير صيانة المركبات',
    elements: [
      { type: 'companyInfo', id: 1 },
      { type: 'header', id: 2, content: 'تقرير الصيانة', fontSize: 26, bold: true, align: 'center', color: '#7c3aed' },
      { type: 'date', id: 3, align: 'center' },
      { type: 'divider', id: 4 },
      { type: 'table', id: 5, dataSource: 'maintenance', headerBg: '#7c3aed' },
      { type: 'maintenanceSummary', id: 6 }
    ]
  }
};

// ==================== المكون الرئيسي ====================
const AdvancedReportDesigner = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const [elements, setElements] = useState([]);
  const [selectedElement, setSelectedElement] = useState(null);
  const [activeTab, setActiveTab] = useState('elements');
  const [loading, setLoading] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [showGrid, setShowGrid] = useState(false);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [previewMode, setPreviewMode] = useState(false);
  
  const [settings, setSettings] = useState({
    companyName: 'نظام إدارة السائقين',
    companyNameEn: 'Driver Management System',
    companyAddress: 'المملكة العربية السعودية',
    companyPhone: '+966 XX XXX XXXX',
    companyEmail: 'info@company.com',
    companyWebsite: 'www.company.com',
    commercialReg: '',
    taxNumber: '',
    logo: '',
    stamp: '',
    watermark: '',
    watermarkOpacity: 0.1,
    pageSize: 'A4',
    orientation: 'portrait',
    margins: { top: 25, right: 20, bottom: 25, left: 20 },
    showHeader: true,
    showFooter: true,
    showPageNumbers: true,
    showWatermark: false,
    footerText: 'جميع الحقوق محفوظة',
    primaryColor: '#0ea5e9',
    secondaryColor: '#64748b',
    accentColor: '#f59e0b',
    fontFamily: 'Arial',
    defaultFontSize: 12
  });

  // جلب البيانات
  const { drivers } = useSelector((state) => state.drivers);
  const { vehicles } = useSelector((state) => state.vehicles);
  const { payments } = useSelector((state) => state.payments);
  const { debts } = useSelector((state) => state.debts);
  const { expenses } = useSelector((state) => state.expenses);
  const { maintenance } = useSelector((state) => state.maintenance);
  const { insurance } = useSelector((state) => state.insurance);
  const { licenses } = useSelector((state) => state.licenses);

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchDrivers());
      dispatch(fetchVehicles());
      dispatch(fetchPayments());
      dispatch(fetchDebts());
      dispatch(fetchExpenses());
      dispatch(fetchMaintenance());
      try { dispatch(fetchInsurances()); } catch(e) {}
      try { dispatch(fetchLicenses()); } catch(e) {}
      
      // تحميل الإعدادات المحفوظة
      const savedSettings = localStorage.getItem('reportDesignerSettings');
      if (savedSettings) setSettings(prev => ({ ...prev, ...JSON.parse(savedSettings) }));
    }
  }, [isOpen, dispatch]);

  // حفظ الإعدادات تلقائياً
  useEffect(() => {
    if (isOpen) {
      localStorage.setItem('reportDesignerSettings', JSON.stringify(settings));
    }
  }, [settings, isOpen]);

  // ==================== مصادر البيانات ====================
  const dataSources = {
    drivers: {
      name: 'السائقين',
      icon: FiUsers,
      color: 'blue',
      data: drivers.map(d => ({
        '#': d.id,
        'الاسم': d.name,
        'الهاتف': d.phone || '-',
        'الحالة': d.status === 'active' ? '✅ نشط' : '❌ غير نشط'
      }))
    },
    drivers_full: {
      name: 'السائقين (تفصيلي)',
      icon: FiUsers,
      color: 'blue',
      data: drivers.map(d => ({
        '#': d.id,
        'الاسم الكامل': d.name,
        'رقم الهاتف': d.phone || '-',
        'البريد الإلكتروني': d.email || '-',
        'رقم الهوية': d.id_number || '-',
        'رقم الرخصة': d.license_number || '-',
        'الحالة': d.status === 'active' ? 'نشط' : d.status === 'inactive' ? 'غير نشط' : 'موقوف',
        'تاريخ الانضمام': d.join_date || d.created_at?.split('T')[0] || '-',
        'المركبة المخصصة': d.vehicle_plate || 'غير مخصص'
      }))
    },
    vehicles: {
      name: 'المركبات',
      icon: FiTruck,
      color: 'green',
      data: vehicles.map(v => ({
        'رقم اللوحة': v.plate_number,
        'الماركة': v.make,
        'الموديل': v.model,
        'السنة': v.year || '-',
        'الحالة': v.status === 'active' ? '✅' : v.status === 'maintenance' ? '🔧' : '❌'
      }))
    },
    vehicles_full: {
      name: 'المركبات (تفصيلي)',
      icon: FiTruck,
      color: 'green',
      data: vehicles.map(v => ({
        'رقم اللوحة': v.plate_number,
        'الماركة': v.make,
        'الموديل': v.model,
        'سنة الصنع': v.year || '-',
        'اللون': v.color || '-',
        'رقم الشاسيه': v.vin || '-',
        'الكيلومترات': v.mileage ? `${v.mileage.toLocaleString()} كم` : '-',
        'الحالة': v.status === 'active' ? 'نشط' : v.status === 'maintenance' ? 'صيانة' : 'غير نشط',
        'السائق': v.assigned_driver_name || 'غير مخصصة',
        'تاريخ التسجيل': v.registration_date || '-'
      }))
    },
    payments: {
      name: 'المدفوعات',
      icon: FiDollarSign,
      color: 'purple',
      data: payments.slice(0, 100).map(p => ({
        '#': p.id,
        'السائق': p.driver_name || '-',
        'المبلغ': `${parseFloat(p.amount || 0).toLocaleString()} ر.س`,
        'نوع الدفع': p.plan === 'daily' ? 'يومي' : p.plan === 'weekly' ? 'أسبوعي' : 'شهري',
        'الحالة': p.status === 'paid' ? '✅ مدفوع' : p.status === 'pending' ? '⏳ معلق' : '❌ متأخر',
        'تاريخ الاستحقاق': p.due_date || '-',
        'تاريخ الدفع': p.paid_date || '-'
      }))
    },
    debts: {
      name: 'الديون',
      icon: FiDollarSign,
      color: 'orange',
      data: (debts || []).map(d => ({
        'السائق': d.driver_name || '-',
        'سبب الدين': d.reason || '-',
        'إجمالي الدين': `${parseFloat(d.total_debt || 0).toLocaleString()} ر.س`,
        'المبلغ المسدد': `${parseFloat(d.paid_amount || 0).toLocaleString()} ر.س`,
        'المتبقي': `${parseFloat(d.remaining_amount || 0).toLocaleString()} ر.س`,
        'الحالة': d.status === 'paid' ? 'مسدد بالكامل' : d.status === 'partial' ? 'سداد جزئي' : 'نشط'
      }))
    },
    expenses: {
      name: 'المصروفات',
      icon: FiDollarSign,
      color: 'red',
      data: (expenses || []).slice(0, 50).map(e => ({
        '#': e.id,
        'الوصف': e.description || '-',
        'المبلغ': `${parseFloat(e.amount || 0).toLocaleString()} ر.س`,
        'الفئة': e.category || '-',
        'التاريخ': e.date || '-',
        'ملاحظات': e.notes || '-'
      }))
    },
    maintenance: {
      name: 'الصيانة',
      icon: FiTool,
      color: 'violet',
      data: (maintenance || []).map(m => ({
        'المركبة': m.vehicle_plate || '-',
        'نوع الصيانة': m.type || '-',
        'الوصف': m.description || '-',
        'التكلفة': `${parseFloat(m.cost || 0).toLocaleString()} ر.س`,
        'التاريخ': m.date || '-',
        'الحالة': m.status === 'completed' ? '✅ مكتمل' : '⏳ قيد التنفيذ'
      }))
    },
    insurance: {
      name: 'التأمين',
      icon: FiCheckSquare,
      color: 'cyan',
      data: (insurance || []).map(i => ({
        'المركبة': i.vehicle_plate || '-',
        'شركة التأمين': i.company || '-',
        'رقم الوثيقة': i.policy_number || '-',
        'تاريخ البدء': i.start_date || '-',
        'تاريخ الانتهاء': i.end_date || '-',
        'الحالة': i.status || '-'
      }))
    }
  };

  // ==================== الإحصائيات ====================
  const getStats = useCallback(() => ({
    totalDrivers: drivers.length,
    activeDrivers: drivers.filter(d => d.status === 'active').length,
    inactiveDrivers: drivers.filter(d => d.status !== 'active').length,
    totalVehicles: vehicles.length,
    activeVehicles: vehicles.filter(v => v.status === 'active').length,
    maintenanceVehicles: vehicles.filter(v => v.status === 'maintenance').length,
    totalPayments: payments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    paidPayments: payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    pendingPayments: payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    overduePayments: payments.filter(p => p.status === 'overdue').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    totalDebts: (debts || []).reduce((sum, d) => sum + parseFloat(d.total_debt || 0), 0),
    paidDebts: (debts || []).reduce((sum, d) => sum + parseFloat(d.paid_amount || 0), 0),
    totalExpenses: (expenses || []).reduce((sum, e) => sum + parseFloat(e.amount || 0), 0),
    totalMaintenance: (maintenance || []).reduce((sum, m) => sum + parseFloat(m.cost || 0), 0)
  }), [drivers, vehicles, payments, debts, expenses, maintenance]);

  // ==================== عناصر الأدوات ====================
  const toolboxItems = [
    // أساسي
    { type: 'companyInfo', icon: FiSquare, label: 'ترويسة الشركة', bgClass: 'bg-blue-100', textClass: 'text-blue-600', category: 'basic' },
    { type: 'letterhead', icon: FiFileText, label: 'ورقة رسمية', bgClass: 'bg-indigo-100', textClass: 'text-indigo-600', category: 'basic' },
    { type: 'header', icon: FiType, label: 'عنوان رئيسي', bgClass: 'bg-purple-100', textClass: 'text-purple-600', category: 'text' },
    { type: 'subheader', icon: FiType, label: 'عنوان فرعي', bgClass: 'bg-violet-100', textClass: 'text-violet-600', category: 'text' },
    { type: 'sectionTitle', icon: FiHash, label: 'عنوان قسم', bgClass: 'bg-fuchsia-100', textClass: 'text-fuchsia-600', category: 'text' },
    { type: 'text', icon: FiAlignRight, label: 'فقرة نصية', bgClass: 'bg-gray-100', textClass: 'text-gray-600', category: 'text' },
    { type: 'bulletList', icon: FiList, label: 'قائمة نقطية', bgClass: 'bg-slate-100', textClass: 'text-slate-600', category: 'text' },
    { type: 'numberedList', icon: FiHash, label: 'قائمة مرقمة', bgClass: 'bg-zinc-100', textClass: 'text-zinc-600', category: 'text' },
    // بيانات
    { type: 'table', icon: FiGrid, label: 'جدول بيانات', bgClass: 'bg-green-100', textClass: 'text-green-600', category: 'data' },
    { type: 'statsCards', icon: FiBarChart2, label: 'بطاقات إحصائية', bgClass: 'bg-emerald-100', textClass: 'text-emerald-600', category: 'data' },
    { type: 'summary', icon: FiCheckSquare, label: 'ملخص شامل', bgClass: 'bg-teal-100', textClass: 'text-teal-600', category: 'data' },
    { type: 'financialSummary', icon: FiDollarSign, label: 'ملخص مالي', bgClass: 'bg-lime-100', textClass: 'text-lime-600', category: 'data' },
    { type: 'chart', icon: FiPieChart, label: 'رسم بياني', bgClass: 'bg-cyan-100', textClass: 'text-cyan-600', category: 'data' },
    // تنسيق
    { type: 'date', icon: FiCalendar, label: 'التاريخ والوقت', bgClass: 'bg-sky-100', textClass: 'text-sky-600', category: 'format' },
    { type: 'reportMeta', icon: FiFileText, label: 'معلومات التقرير', bgClass: 'bg-blue-100', textClass: 'text-blue-600', category: 'format' },
    { type: 'divider', icon: FiList, label: 'خط فاصل', bgClass: 'bg-gray-100', textClass: 'text-gray-600', category: 'format' },
    { type: 'spacer', icon: FiSquare, label: 'مسافة فارغة', bgClass: 'bg-slate-100', textClass: 'text-slate-600', category: 'format' },
    { type: 'pageBreak', icon: FiMaximize2, label: 'صفحة جديدة', bgClass: 'bg-zinc-100', textClass: 'text-zinc-600', category: 'format' },
    // رسمي
    { type: 'signature', icon: FiEdit2, label: 'توقيع', bgClass: 'bg-red-100', textClass: 'text-red-600', category: 'official' },
    { type: 'multiSignature', icon: FiUsers, label: 'توقيعات متعددة', bgClass: 'bg-rose-100', textClass: 'text-rose-600', category: 'official' },
    { type: 'stamp', icon: FiCheckSquare, label: 'ختم', bgClass: 'bg-pink-100', textClass: 'text-pink-600', category: 'official' },
    { type: 'qrCode', icon: FiGrid, label: 'رمز QR', bgClass: 'bg-fuchsia-100', textClass: 'text-fuchsia-600', category: 'official' },
    // خاص
    { type: 'image', icon: FiImage, label: 'صورة', bgClass: 'bg-amber-100', textClass: 'text-amber-600', category: 'media' },
    { type: 'twoColumns', icon: FiLayers, label: 'عمودين', bgClass: 'bg-orange-100', textClass: 'text-orange-600', category: 'layout' },
    { type: 'threeColumns', icon: FiGrid, label: 'ثلاثة أعمدة', bgClass: 'bg-yellow-100', textClass: 'text-yellow-600', category: 'layout' },
    { type: 'box', icon: FiSquare, label: 'مربع نص', bgClass: 'bg-lime-100', textClass: 'text-lime-600', category: 'layout' },
    { type: 'highlight', icon: FiActivity, label: 'نص مميز', bgClass: 'bg-green-100', textClass: 'text-green-600', category: 'layout' }
  ];

  const categories = [
    { id: 'all', name: 'الكل' },
    { id: 'basic', name: 'أساسي' },
    { id: 'text', name: 'نصوص' },
    { id: 'data', name: 'بيانات' },
    { id: 'format', name: 'تنسيق' },
    { id: 'official', name: 'رسمي' },
    { id: 'media', name: 'وسائط' },
    { id: 'layout', name: 'تخطيط' }
  ];

  // ==================== الدوال الأساسية ====================
  const getDefaultProps = (type) => {
    const defaults = {
      header: { content: 'عنوان التقرير', fontSize: 28, bold: true, align: 'center', color: '#1e40af', underline: false, italic: false },
      subheader: { content: 'عنوان فرعي', fontSize: 20, bold: true, align: 'right', color: '#374151' },
      sectionTitle: { content: '◆ عنوان القسم', fontSize: 16, bold: true, align: 'right', color: settings.primaryColor, showLine: true },
      text: { content: 'أدخل النص هنا...', fontSize: 14, bold: false, align: 'right', color: '#4b5563', lineHeight: 1.6 },
      table: { dataSource: 'drivers', headerBg: settings.primaryColor, headerColor: '#ffffff', showBorders: true, zebra: true, maxRows: 0, fontSize: 11 },
      divider: { color: '#e5e7eb', thickness: 1, style: 'solid', width: 100 },
      spacer: { height: 25 },
      signature: { label: 'التوقيع', name: '', title: '', showLine: true, showStamp: false, position: 'left', showDate: false },
      multiSignature: { signatures: [{ name: '', title: '', position: 'right' }, { name: '', title: '', position: 'left' }] },
      date: { format: 'full', align: 'center', prefix: 'التاريخ: ', showTime: false, showHijri: true },
      companyInfo: { showLogo: true, showName: true, showNameEn: false, showAddress: true, showPhone: true, showEmail: false, showWebsite: false, layout: 'centered' },
      letterhead: { style: 'modern', showBorder: true },
      summary: { showDrivers: true, showVehicles: true, showPayments: true, showDebts: false, showExpenses: false, layout: 'grid' },
      financialSummary: { showIncome: true, showExpenses: true, showDebts: true, showNet: true },
      statsCards: { stats: ['drivers', 'vehicles', 'payments'], columns: 3 },
      bulletList: { items: ['العنصر الأول', 'العنصر الثاني', 'العنصر الثالث'], bulletStyle: 'disc', color: '#374151' },
      numberedList: { items: ['العنصر الأول', 'العنصر الثاني', 'العنصر الثالث'], color: '#374151' },
      reportMeta: { showReportNumber: true, showDate: true, showPreparedBy: true, preparedBy: '' },
      chart: { chartType: 'driverStatus', title: 'توزيع الحالات' },
      pageBreak: {},
      image: { src: '', width: 200, align: 'center', caption: '' },
      twoColumns: { leftContent: '', rightContent: '', gap: 20 },
      threeColumns: { col1: '', col2: '', col3: '', gap: 15 },
      box: { content: '', bgColor: '#f3f4f6', borderColor: '#e5e7eb', padding: 15 },
      highlight: { content: 'نص مميز', bgColor: '#fef3c7', textColor: '#92400e', icon: '⚠️' },
      stamp: { type: 'official', text: 'معتمد' },
      qrCode: { content: '', size: 100 }
    };
    return defaults[type] || {};
  };

  // Undo/Redo
  const saveState = () => {
    setUndoStack(prev => [...prev.slice(-20), JSON.stringify(elements)]);
    setRedoStack([]);
  };

  const undo = () => {
    if (undoStack.length > 0) {
      const prevState = undoStack[undoStack.length - 1];
      setRedoStack(prev => [...prev, JSON.stringify(elements)]);
      setElements(JSON.parse(prevState));
      setUndoStack(prev => prev.slice(0, -1));
    }
  };

  const redo = () => {
    if (redoStack.length > 0) {
      const nextState = redoStack[redoStack.length - 1];
      setUndoStack(prev => [...prev, JSON.stringify(elements)]);
      setElements(JSON.parse(nextState));
      setRedoStack(prev => prev.slice(0, -1));
    }
  };

  const addElement = (type) => {
    saveState();
    const newElement = { id: Date.now(), type, ...getDefaultProps(type) };
    setElements([...elements, newElement]);
    setSelectedElement(newElement.id);
    toast.success(`تم إضافة: ${toolboxItems.find(t => t.type === type)?.label || type}`);
  };

  const updateElement = (id, updates) => {
    saveState();
    setElements(elements.map(el => el.id === id ? { ...el, ...updates } : el));
  };

  const deleteElement = (id) => {
    saveState();
    setElements(elements.filter(el => el.id !== id));
    if (selectedElement === id) setSelectedElement(null);
  };

  const duplicateElement = (id) => {
    saveState();
    const element = elements.find(el => el.id === id);
    if (element) {
      const newElement = { ...element, id: Date.now() };
      const index = elements.findIndex(el => el.id === id);
      const newElements = [...elements];
      newElements.splice(index + 1, 0, newElement);
      setElements(newElements);
      setSelectedElement(newElement.id);
    }
  };

  const moveElement = (id, direction) => {
    saveState();
    const index = elements.findIndex(el => el.id === id);
    if (direction === 'up' && index > 0) {
      const newElements = [...elements];
      [newElements[index - 1], newElements[index]] = [newElements[index], newElements[index - 1]];
      setElements(newElements);
    } else if (direction === 'down' && index < elements.length - 1) {
      const newElements = [...elements];
      [newElements[index], newElements[index + 1]] = [newElements[index + 1], newElements[index]];
      setElements(newElements);
    }
  };

  const loadTemplate = (templateKey) => {
    saveState();
    const template = ADVANCED_TEMPLATES[templateKey];
    if (template) {
      setElements(template.elements.map(el => ({ ...getDefaultProps(el.type), ...el, id: Date.now() + Math.random() })));
      toast.success(`تم تحميل: ${template.name}`);
    }
  };

  const clearAll = () => {
    if (window.confirm('هل تريد مسح جميع العناصر؟')) {
      saveState();
      setElements([]);
      setSelectedElement(null);
    }
  };

  const handleImageUpload = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSettings(prev => ({ ...prev, [field]: reader.result }));
      reader.readAsDataURL(file);
    }
  };

  // ==================== طباعة مباشرة ====================
  const handlePrint = () => {
    if (elements.length === 0) {
      toast.error('أضف عناصر للتقرير أولاً');
      return;
    }
    
    const printContent = document.getElementById('report-canvas');
    if (!printContent) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>${settings.companyName} - تقرير</title>
        <style>
          @page { size: A4; margin: ${settings.margins.top}mm ${settings.margins.right}mm ${settings.margins.bottom}mm ${settings.margins.left}mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: Arial, sans-serif; direction: rtl; padding: 20px; color: #333; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
          th { background: ${settings.primaryColor}; color: white; }
          tr:nth-child(even) { background: #f9f9f9; }
          .header { text-align: center; margin-bottom: 20px; }
          .signature { margin-top: 40px; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>${printContent.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  };

  // ==================== تصدير Word ====================
  const exportToWord = async () => {
    if (elements.length === 0) {
      toast.error('أضف عناصر للتقرير أولاً');
      return;
    }
    
    setLoading(true);
    try {
      const docChildren = [];
      const stats = getStats();

      for (const element of elements) {
        const align = element.align === 'center' ? AlignmentType.CENTER : element.align === 'left' ? AlignmentType.LEFT : AlignmentType.RIGHT;
        
        switch (element.type) {
          case 'companyInfo':
          case 'letterhead':
            docChildren.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [new TextRun({ text: settings.companyName, bold: true, size: 44, color: settings.primaryColor.replace('#', ''), font: settings.fontFamily })]
              })
            );
            if (element.showNameEn && settings.companyNameEn) {
              docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: settings.companyNameEn, size: 24, color: '64748B', font: settings.fontFamily })] }));
            }
            if (settings.companyAddress) {
              docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `📍 ${settings.companyAddress}`, size: 20, color: '64748B', font: settings.fontFamily })] }));
            }
            if (settings.companyPhone) {
              docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `📞 ${settings.companyPhone}`, size: 20, color: '64748B', font: settings.fontFamily })] }));
            }
            if (element.showEmail && settings.companyEmail) {
              docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `✉️ ${settings.companyEmail}`, size: 20, color: '64748B', font: settings.fontFamily })] }));
            }
            docChildren.push(new Paragraph({ spacing: { after: 200 }, children: [] }));
            break;

          case 'header':
          case 'subheader':
          case 'text':
            docChildren.push(
              new Paragraph({
                alignment: align,
                spacing: { before: 150, after: 150 },
                children: [new TextRun({
                  text: element.content,
                  bold: element.bold,
                  italics: element.italic,
                  size: element.fontSize * 2,
                  color: element.color?.replace('#', '') || '1F2937',
                  font: settings.fontFamily,
                  underline: element.underline ? {} : undefined
                })]
              })
            );
            break;

          case 'sectionTitle':
            docChildren.push(
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 300, after: 150 },
                border: element.showLine ? { bottom: { style: BorderStyle.SINGLE, size: 12, color: settings.primaryColor.replace('#', '') } } : undefined,
                children: [new TextRun({ text: element.content, bold: true, size: element.fontSize * 2, color: settings.primaryColor.replace('#', ''), font: settings.fontFamily })]
              })
            );
            break;

          case 'date':
            const dateOptions = { year: 'numeric', month: 'long', day: 'numeric' };
            if (element.format === 'full') dateOptions.weekday = 'long';
            let dateStr = new Date().toLocaleDateString('ar-SA', dateOptions);
            if (element.showTime) dateStr += ` - ${new Date().toLocaleTimeString('ar-SA')}`;
            docChildren.push(new Paragraph({ alignment: align, spacing: { after: 200 }, children: [new TextRun({ text: `${element.prefix || ''}${dateStr}`, size: 22, color: '64748B', font: settings.fontFamily })] }));
            break;

          case 'reportMeta':
            const reportNum = `RPT-${Date.now().toString().slice(-6)}`;
            docChildren.push(
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 150 },
                children: [
                  new TextRun({ text: `رقم التقرير: ${reportNum}`, size: 20, color: '64748B', font: settings.fontFamily }),
                  new TextRun({ text: `  |  التاريخ: ${new Date().toLocaleDateString('ar-SA')}`, size: 20, color: '64748B', font: settings.fontFamily })
                ]
              })
            );
            break;

          case 'divider':
            docChildren.push(new Paragraph({ spacing: { before: 150, after: 150 }, border: { bottom: { style: BorderStyle.SINGLE, size: element.thickness * 8, color: element.color?.replace('#', '') || 'E5E7EB' } }, children: [] }));
            break;

          case 'spacer':
            docChildren.push(new Paragraph({ spacing: { before: element.height * 20 }, children: [] }));
            break;

          case 'pageBreak':
            docChildren.push(new Paragraph({ children: [new PageBreak()] }));
            break;

          case 'summary':
          case 'statsCards':
            docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 100 }, children: [new TextRun({ text: '══════════ ملخص التقرير ══════════', bold: true, size: 24, color: settings.primaryColor.replace('#', ''), font: settings.fontFamily })] }));
            const summaryItems = [];
            if (element.showDrivers !== false) summaryItems.push(`👥 إجمالي السائقين: ${stats.totalDrivers} (${stats.activeDrivers} نشط)`);
            if (element.showVehicles !== false) summaryItems.push(`🚗 إجمالي المركبات: ${stats.totalVehicles} (${stats.activeVehicles} نشط)`);
            if (element.showPayments) summaryItems.push(`💰 إجمالي المدفوعات: ${stats.totalPayments.toLocaleString()} ر.س`);
            if (element.showDebts) summaryItems.push(`📊 إجمالي الديون: ${stats.totalDebts.toLocaleString()} ر.س`);
            if (element.showExpenses) summaryItems.push(`💸 إجمالي المصروفات: ${stats.totalExpenses.toLocaleString()} ر.س`);
            summaryItems.forEach(item => docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: item, size: 22, font: settings.fontFamily })] })));
            docChildren.push(new Paragraph({ spacing: { after: 200 }, children: [] }));
            break;

          case 'financialSummary':
            docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [new TextRun({ text: '💰 الملخص المالي', bold: true, size: 28, color: '059669', font: settings.fontFamily })] }));
            const finItems = [
              `الإيرادات: ${stats.paidPayments.toLocaleString()} ر.س`,
              `المصروفات: ${stats.totalExpenses.toLocaleString()} ر.س`,
              `الديون المستحقة: ${(stats.totalDebts - stats.paidDebts).toLocaleString()} ر.س`,
              `صافي الربح: ${(stats.paidPayments - stats.totalExpenses).toLocaleString()} ر.س`
            ];
            finItems.forEach(item => docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: item, size: 22, font: settings.fontFamily })] })));
            break;

          case 'bulletList':
          case 'numberedList':
            (element.items || []).forEach((item, idx) => {
              const prefix = element.type === 'numberedList' ? `${idx + 1}. ` : '• ';
              docChildren.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: prefix + item, size: 22, color: element.color?.replace('#', '') || '374151', font: settings.fontFamily })] }));
            });
            break;

          case 'table':
            const sourceData = dataSources[element.dataSource]?.data || [];
            let tableData = element.maxRows > 0 ? sourceData.slice(0, element.maxRows) : sourceData;
            
            if (tableData.length > 0) {
              const headers = Object.keys(tableData[0]);
              const tableRows = [
                new TableRow({
                  tableHeader: true,
                  children: headers.map(h => new TableCell({
                    shading: { fill: element.headerBg?.replace('#', '') || settings.primaryColor.replace('#', '') },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, color: element.headerColor?.replace('#', '') || 'FFFFFF', size: (element.fontSize || 11) * 2, font: settings.fontFamily })] })]
                  }))
                }),
                ...tableData.map((row, idx) => new TableRow({
                  children: headers.map(h => new TableCell({
                    shading: { fill: element.zebra && idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF' },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(row[h] ?? '-'), size: (element.fontSize || 11) * 2, font: settings.fontFamily })] })]
                  }))
                }))
              ];
              docChildren.push(new Table({ rows: tableRows, width: { size: 100, type: WidthType.PERCENTAGE } }));
              docChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 200 }, children: [new TextRun({ text: `إجمالي السجلات: ${tableData.length}`, size: 18, color: '94A3B8', font: settings.fontFamily })] }));
            }
            break;

          case 'signature':
            docChildren.push(new Paragraph({ spacing: { before: 500 }, children: [] }));
            const sigAlign = element.position === 'center' ? AlignmentType.CENTER : element.position === 'right' ? AlignmentType.RIGHT : AlignmentType.LEFT;
            if (element.showLine) docChildren.push(new Paragraph({ alignment: sigAlign, children: [new TextRun({ text: '________________________', size: 22, font: settings.fontFamily })] }));
            docChildren.push(new Paragraph({ alignment: sigAlign, children: [new TextRun({ text: element.name || element.label || 'التوقيع', bold: true, size: 24, font: settings.fontFamily })] }));
            if (element.title) docChildren.push(new Paragraph({ alignment: sigAlign, children: [new TextRun({ text: element.title, size: 20, color: '64748B', font: settings.fontFamily })] }));
            if (element.showDate) docChildren.push(new Paragraph({ alignment: sigAlign, children: [new TextRun({ text: `التاريخ: ${new Date().toLocaleDateString('ar-SA')}`, size: 18, color: '94A3B8', font: settings.fontFamily })] }));
            break;

          case 'multiSignature':
            docChildren.push(new Paragraph({ spacing: { before: 400 }, children: [] }));
            const sigTable = new Table({
              rows: [new TableRow({
                children: (element.signatures || []).map(sig => new TableCell({
                  borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                  children: [
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '________________', size: 22, font: settings.fontFamily })] }),
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: sig.name || 'التوقيع', bold: true, size: 22, font: settings.fontFamily })] }),
                    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: sig.title || '', size: 18, color: '64748B', font: settings.fontFamily })] })
                  ]
                }))
              })],
              width: { size: 100, type: WidthType.PERCENTAGE }
            });
            docChildren.push(sigTable);
            break;

          case 'highlight':
          case 'box':
            docChildren.push(new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 150, after: 150 },
              shading: { fill: element.bgColor?.replace('#', '') || 'FEF3C7' },
              children: [new TextRun({ text: (element.icon || '') + ' ' + element.content, size: 24, color: element.textColor?.replace('#', '') || '92400E', font: settings.fontFamily })]
            }));
            break;
        }
      }

      // إنشاء المستند
      const doc = new Document({
        sections: [{
          properties: {
            page: { margin: { top: settings.margins.top * 56.7, right: settings.margins.right * 56.7, bottom: settings.margins.bottom * 56.7, left: settings.margins.left * 56.7 } }
          },
          headers: settings.showHeader ? {
            default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: settings.companyName, size: 18, color: '94A3B8', font: settings.fontFamily })] })] })
          } : undefined,
          footers: settings.showFooter ? {
            default: new Footer({
              children: [new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${settings.footerText} © ${new Date().getFullYear()}`, size: 16, color: '94A3B8', font: settings.fontFamily }),
                  ...(settings.showPageNumbers ? [
                    new TextRun({ text: ' | صفحة ', size: 16, color: '94A3B8', font: settings.fontFamily }),
                    new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '94A3B8' }),
                    new TextRun({ text: ' من ', size: 16, color: '94A3B8', font: settings.fontFamily }),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '94A3B8' })
                  ] : [])
                ]
              })]
            })
          } : undefined,
          children: docChildren
        }]
      });

      const blob = await Packer.toBlob(doc);
      const filename = `تقرير_${new Date().toLocaleDateString('ar-SA').replace(/\//g, '-')}.docx`;
      saveAs(blob, filename);
      toast.success('🎉 تم تصدير التقرير بنجاح!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('خطأ في التصدير: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // ==================== واجهة المستخدم ====================
  const filteredTools = toolboxItems.filter(item => {
    const matchesSearch = item.label.includes(searchTerm);
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const stats = getStats();

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-gray-100 w-full h-full flex flex-col">
        {/* ==================== Header ==================== */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
                <FiFileText className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">مصمم التقارير المتقدم</h2>
                <p className="text-white/70 text-xs">{elements.length} عنصر • {Object.keys(dataSources).length} مصدر بيانات</p>
              </div>
            </div>
            
            {/* أدوات التحكم */}
            <div className="flex items-center gap-1 mr-4 bg-indigo-700/50 rounded-lg p-1">
              <button onClick={undo} disabled={undoStack.length === 0} className="p-2 text-white hover:bg-indigo-800 rounded disabled:opacity-30" title="تراجع">
                <FiRotateCw className="w-4 h-4" />
              </button>
              <button onClick={redo} disabled={redoStack.length === 0} className="p-2 text-white hover:bg-indigo-800 rounded disabled:opacity-30" title="إعادة">
                <FiRotateCw className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-indigo-400 mx-1" />
              <button onClick={() => setZoom(Math.max(50, zoom - 10))} className="p-2 text-white hover:bg-indigo-800 rounded" title="تصغير">
                <FiZoomOut className="w-4 h-4" />
              </button>
              <span className="text-white text-xs w-12 text-center">{zoom}%</span>
              <button onClick={() => setZoom(Math.min(150, zoom + 10))} className="p-2 text-white hover:bg-indigo-800 rounded" title="تكبير">
                <FiZoomIn className="w-4 h-4" />
              </button>
              <div className="w-px h-6 bg-indigo-400 mx-1" />
              <button onClick={() => setShowGrid(!showGrid)} className={`p-2 rounded ${showGrid ? 'bg-indigo-800 text-white' : 'text-white hover:bg-indigo-800'}`} title="الشبكة">
                <FiGrid className="w-4 h-4" />
              </button>
              <button onClick={() => setPreviewMode(!previewMode)} className={`p-2 rounded ${previewMode ? 'bg-indigo-800 text-white' : 'text-white hover:bg-indigo-800'}`} title="معاينة">
                <FiEye className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={clearAll} className="px-3 py-2 bg-indigo-700 text-white rounded-lg hover:bg-indigo-800 text-sm flex items-center gap-2" title="مسح الكل">
              <FiRefreshCw className="w-4 h-4" /> جديد
            </button>
            <button onClick={() => {
              const name = prompt('اسم القالب:');
              if (name) {
                const templates = JSON.parse(localStorage.getItem('customReportTemplates') || '[]');
                templates.push({ name, elements, settings, createdAt: new Date().toISOString() });
                localStorage.setItem('customReportTemplates', JSON.stringify(templates));
                toast.success('تم حفظ القالب');
              }
            }} disabled={elements.length === 0} className="px-3 py-2 bg-indigo-700 text-white rounded-lg hover:bg-indigo-800 text-sm flex items-center gap-2 disabled:opacity-50" title="حفظ كقالب">
              <FiSave className="w-4 h-4" /> حفظ
            </button>
            <button onClick={handlePrint} disabled={elements.length === 0}
              className="px-3 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm flex items-center gap-2 disabled:opacity-50" title="طباعة">
              <FiPrinter className="w-4 h-4" /> طباعة
            </button>
            <button onClick={exportToWord} disabled={loading || elements.length === 0}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium flex items-center gap-2 disabled:opacity-50 shadow-lg" title="تصدير Word">
              <FiDownload className="w-5 h-5" /> {loading ? 'جاري...' : 'تصدير Word'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-indigo-700 rounded-lg text-white" title="إغلاق">
              <FiX className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* ==================== Sidebar ==================== */}
          <div className="w-72 bg-white border-l flex flex-col shadow-lg">
            {/* Tabs */}
            <div className="flex border-b bg-gray-50">
              {[
                { id: 'elements', label: 'العناصر', icon: FiLayers },
                { id: 'templates', label: 'القوالب', icon: FiCopy },
                { id: 'settings', label: 'الإعدادات', icon: FiSettings }
              ].map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition border-b-2 ${
                    activeTab === tab.id ? 'text-indigo-600 border-indigo-600 bg-white' : 'text-gray-500 border-transparent hover:text-gray-700'
                  }`}>
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* العناصر */}
              {activeTab === 'elements' && (
                <div className="p-3">
                  {/* بحث */}
                  <div className="relative mb-3">
                    <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                      placeholder="بحث..." className="w-full pr-9 pl-3 py-2 border rounded-lg text-sm" />
                  </div>
                  
                  {/* فلتر */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {categories.map(cat => (
                      <button key={cat.id} onClick={() => setFilterCategory(cat.id)}
                        className={`px-2 py-1 text-xs rounded-full transition ${
                          filterCategory === cat.id ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}>
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  {/* العناصر */}
                  <div className="grid grid-cols-2 gap-2">
                    {filteredTools.map(item => (
                      <button key={item.type} onClick={() => addElement(item.type)}
                        className="flex flex-col items-center gap-1 p-3 bg-gray-50 border rounded-xl hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-md transition group">
                        <div className={`w-8 h-8 rounded-lg ${item.bgClass} flex items-center justify-center group-hover:scale-110 transition`}>
                          <item.icon className={`w-4 h-4 ${item.textClass}`} />
                        </div>
                        <span className="text-xs text-gray-700 text-center leading-tight">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* القوالب */}
              {activeTab === 'templates' && (
                <div className="p-3 space-y-4">
                  <h4 className="font-bold text-gray-700 text-sm">قوالب جاهزة</h4>
                  <div className="space-y-2">
                    {Object.entries(ADVANCED_TEMPLATES).map(([key, template]) => (
                      <button key={key} onClick={() => loadTemplate(key)}
                        className="w-full p-3 bg-gradient-to-r from-gray-50 to-white border rounded-xl hover:border-indigo-400 hover:shadow-md transition text-right">
                        <p className="font-medium text-gray-800">{template.name}</p>
                        <p className="text-xs text-gray-500">{template.description}</p>
                      </button>
                    ))}
                  </div>
                  
                  {/* القوالب المحفوظة */}
                  {(() => {
                    const saved = JSON.parse(localStorage.getItem('customReportTemplates') || '[]');
                    if (saved.length === 0) return null;
                    return (
                      <>
                        <h4 className="font-bold text-gray-700 text-sm mt-4">قوالبي</h4>
                        <div className="space-y-2">
                          {saved.map((t, i) => (
                            <button key={i} onClick={() => { setElements(t.elements.map(el => ({ ...el, id: Date.now() + Math.random() }))); toast.success('تم التحميل'); }}
                              className="w-full p-3 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl hover:shadow-md transition text-right">
                              <p className="font-medium text-indigo-800">📁 {t.name}</p>
                              <p className="text-xs text-gray-500">{t.elements.length} عنصر</p>
                            </button>
                          ))}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* الإعدادات */}
              {activeTab === 'settings' && (
                <div className="p-3 space-y-4">
                  <div className="space-y-3">
                    <h4 className="font-bold text-gray-700 text-sm">معلومات الشركة</h4>
                    <input type="text" value={settings.companyName} onChange={e => setSettings(p => ({ ...p, companyName: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="اسم الشركة" />
                    <input type="text" value={settings.companyNameEn} onChange={e => setSettings(p => ({ ...p, companyNameEn: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="الاسم بالإنجليزية" />
                    <input type="text" value={settings.companyAddress} onChange={e => setSettings(p => ({ ...p, companyAddress: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="العنوان" />
                    <input type="text" value={settings.companyPhone} onChange={e => setSettings(p => ({ ...p, companyPhone: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="الهاتف" />
                    <input type="text" value={settings.companyEmail} onChange={e => setSettings(p => ({ ...p, companyEmail: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="البريد الإلكتروني" />
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-gray-700 text-sm">الألوان</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-500">الرئيسي</label>
                        <input type="color" value={settings.primaryColor} onChange={e => setSettings(p => ({ ...p, primaryColor: e.target.value }))}
                          className="w-full h-8 rounded cursor-pointer" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">الثانوي</label>
                        <input type="color" value={settings.secondaryColor} onChange={e => setSettings(p => ({ ...p, secondaryColor: e.target.value }))}
                          className="w-full h-8 rounded cursor-pointer" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-gray-700 text-sm">الشعار</h4>
                    <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 border rounded-lg cursor-pointer hover:bg-gray-100">
                      {settings.logo ? <img src={settings.logo} alt="" className="w-8 h-8 object-contain" /> : <FiImage className="w-5 h-5 text-gray-400" />}
                      <span className="text-sm text-gray-600">{settings.logo ? 'تغيير' : 'رفع شعار'}</span>
                      <input type="file" accept="image/*" onChange={e => handleImageUpload(e, 'logo')} className="hidden" />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold text-gray-700 text-sm">خيارات</h4>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.showHeader} onChange={e => setSettings(p => ({ ...p, showHeader: e.target.checked }))} className="rounded" />
                      <span className="text-sm">ترويسة الصفحة</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.showFooter} onChange={e => setSettings(p => ({ ...p, showFooter: e.target.checked }))} className="rounded" />
                      <span className="text-sm">تذييل الصفحة</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={settings.showPageNumbers} onChange={e => setSettings(p => ({ ...p, showPageNumbers: e.target.checked }))} className="rounded" />
                      <span className="text-sm">أرقام الصفحات</span>
                    </label>
                  </div>

                  <div>
                    <label className="text-xs text-gray-500">نص التذييل</label>
                    <input type="text" value={settings.footerText} onChange={e => setSettings(p => ({ ...p, footerText: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ==================== Canvas ==================== */}
          <div className={`flex-1 overflow-auto p-6 ${showGrid ? 'bg-grid' : 'bg-gray-200'}`} style={{ backgroundSize: showGrid ? '20px 20px' : 'auto' }}>
            <div className="flex justify-center" style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}>
              <div id="report-canvas" className={`bg-white shadow-2xl rounded-lg w-[210mm] min-h-[297mm] p-10 ${previewMode ? '' : ''}`} style={{ fontFamily: settings.fontFamily }}>
                {elements.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 py-40">
                    <div className="w-24 h-24 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-6">
                      <FiFileText className="w-12 h-12 text-indigo-400" />
                    </div>
                    <h3 className="text-xl font-medium mb-2 text-gray-600">ابدأ تصميم تقريرك</h3>
                    <p className="text-sm text-gray-400 mb-6">اختر قالب جاهز أو أضف عناصر من القائمة</p>
                    <div className="flex gap-2">
                      <button onClick={() => loadTemplate('driversReport')} className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg text-sm hover:bg-indigo-200">
                        📋 تقرير السائقين
                      </button>
                      <button onClick={() => loadTemplate('financialReport')} className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200">
                        💰 تقرير مالي
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {elements.map((element, index) => (
                      <div key={element.id} onClick={() => !previewMode && setSelectedElement(element.id)}
                        className={`relative group rounded-lg transition-all ${previewMode ? '' : 'cursor-pointer'} ${
                          !previewMode && selectedElement === element.id ? 'ring-2 ring-indigo-500 ring-offset-2 bg-indigo-50/30' : !previewMode ? 'hover:bg-gray-50' : ''
                        }`}>
                        
                        {/* Controls */}
                        {!previewMode && (
                          <div className={`absolute -top-3 left-2 flex gap-1 transition-opacity z-10 ${selectedElement === element.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <button onClick={e => { e.stopPropagation(); moveElement(element.id, 'up'); }} disabled={index === 0}
                              className="p-1.5 bg-gray-800 text-white rounded text-xs hover:bg-gray-700 disabled:opacity-30 shadow">
                              <FiChevronUp className="w-3 h-3" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); moveElement(element.id, 'down'); }} disabled={index === elements.length - 1}
                              className="p-1.5 bg-gray-800 text-white rounded text-xs hover:bg-gray-700 disabled:opacity-30 shadow">
                              <FiChevronDown className="w-3 h-3" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); duplicateElement(element.id); }}
                              className="p-1.5 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-700 shadow">
                              <FiCopy className="w-3 h-3" />
                            </button>
                            <button onClick={e => { e.stopPropagation(); deleteElement(element.id); }}
                              className="p-1.5 bg-red-600 text-white rounded text-xs hover:bg-red-700 shadow">
                              <FiTrash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {/* Element Render */}
                        <div className="p-2">
                          {/* Company Info / Letterhead */}
                          {(element.type === 'companyInfo' || element.type === 'letterhead') && (
                            <div className="text-center py-4 border-b-2 border-gray-200 mb-4">
                              {settings.logo && <img src={settings.logo} alt="Logo" className="h-20 mx-auto mb-3" />}
                              <h1 className="text-3xl font-bold" style={{ color: settings.primaryColor }}>{settings.companyName}</h1>
                              {element.showNameEn && settings.companyNameEn && <p className="text-gray-500 text-lg">{settings.companyNameEn}</p>}
                              <div className="flex justify-center gap-4 mt-2 text-sm text-gray-500">
                                {settings.companyAddress && <span>📍 {settings.companyAddress}</span>}
                                {settings.companyPhone && <span>📞 {settings.companyPhone}</span>}
                                {element.showEmail && settings.companyEmail && <span>✉️ {settings.companyEmail}</span>}
                              </div>
                            </div>
                          )}

                          {/* Headers & Text */}
                          {['header', 'subheader', 'text'].includes(element.type) && (
                            <div style={{ textAlign: element.align, color: element.color }}>
                              <span style={{ fontSize: element.fontSize, fontWeight: element.bold ? 'bold' : 'normal', fontStyle: element.italic ? 'italic' : 'normal', textDecoration: element.underline ? 'underline' : 'none' }}>
                                {element.content}
                              </span>
                            </div>
                          )}

                          {/* Section Title */}
                          {element.type === 'sectionTitle' && (
                            <div className={`py-2 ${element.showLine ? 'border-b-2' : ''}`} style={{ borderColor: settings.primaryColor }}>
                              <span className="font-bold" style={{ fontSize: element.fontSize, color: settings.primaryColor }}>{element.content}</span>
                            </div>
                          )}

                          {/* Date */}
                          {element.type === 'date' && (
                            <div style={{ textAlign: element.align }} className="text-gray-600 py-2">
                              {element.prefix}{new Date().toLocaleDateString('ar-SA', { weekday: element.format === 'full' ? 'long' : undefined, year: 'numeric', month: 'long', day: 'numeric' })}
                              {element.showTime && ` - ${new Date().toLocaleTimeString('ar-SA')}`}
                            </div>
                          )}

                          {/* Report Meta */}
                          {element.type === 'reportMeta' && (
                            <div className="flex justify-between text-sm text-gray-500 py-2 border-b">
                              <span>رقم التقرير: RPT-{Date.now().toString().slice(-6)}</span>
                              <span>التاريخ: {new Date().toLocaleDateString('ar-SA')}</span>
                              {element.preparedBy && <span>إعداد: {element.preparedBy}</span>}
                            </div>
                          )}

                          {/* Divider */}
                          {element.type === 'divider' && (
                            <div className="py-2">
                              <hr style={{ borderColor: element.color, borderWidth: element.thickness, width: `${element.width}%`, margin: '0 auto' }} />
                            </div>
                          )}

                          {/* Spacer */}
                          {element.type === 'spacer' && !previewMode && (
                            <div style={{ height: element.height }} className="bg-gray-50 rounded flex items-center justify-center text-xs text-gray-400 border border-dashed">
                              مسافة {element.height}px
                            </div>
                          )}
                          {element.type === 'spacer' && previewMode && <div style={{ height: element.height }} />}

                          {/* Page Break */}
                          {element.type === 'pageBreak' && !previewMode && (
                            <div className="py-4 text-center">
                              <span className="px-4 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">--- صفحة جديدة ---</span>
                            </div>
                          )}

                          {/* Stats Cards */}
                          {(element.type === 'summary' || element.type === 'statsCards') && (
                            <div className="py-4">
                              <div className="text-center mb-4">
                                <span className="text-lg font-bold" style={{ color: settings.primaryColor }}>══════════ ملخص التقرير ══════════</span>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {element.showDrivers !== false && (
                                  <div className="bg-blue-50 p-4 rounded-xl text-center border border-blue-100">
                                    <FiUsers className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-blue-600">{stats.totalDrivers}</p>
                                    <p className="text-sm text-gray-600">السائقين</p>
                                    <p className="text-xs text-green-600">{stats.activeDrivers} نشط</p>
                                  </div>
                                )}
                                {element.showVehicles !== false && (
                                  <div className="bg-green-50 p-4 rounded-xl text-center border border-green-100">
                                    <FiTruck className="w-8 h-8 text-green-500 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-green-600">{stats.totalVehicles}</p>
                                    <p className="text-sm text-gray-600">المركبات</p>
                                    <p className="text-xs text-green-600">{stats.activeVehicles} نشط</p>
                                  </div>
                                )}
                                {element.showPayments && (
                                  <div className="bg-purple-50 p-4 rounded-xl text-center border border-purple-100">
                                    <FiDollarSign className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-purple-600">{stats.totalPayments.toLocaleString()}</p>
                                    <p className="text-sm text-gray-600">المدفوعات (ر.س)</p>
                                  </div>
                                )}
                                {element.showDebts && (
                                  <div className="bg-orange-50 p-4 rounded-xl text-center border border-orange-100">
                                    <FiActivity className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-orange-600">{stats.totalDebts.toLocaleString()}</p>
                                    <p className="text-sm text-gray-600">الديون (ر.س)</p>
                                  </div>
                                )}
                                {element.showExpenses && (
                                  <div className="bg-red-50 p-4 rounded-xl text-center border border-red-100">
                                    <FiDollarSign className="w-8 h-8 text-red-500 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-red-600">{stats.totalExpenses.toLocaleString()}</p>
                                    <p className="text-sm text-gray-600">المصروفات (ر.س)</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Financial Summary */}
                          {element.type === 'financialSummary' && (
                            <div className="py-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6">
                              <h3 className="text-xl font-bold text-green-700 text-center mb-4">💰 الملخص المالي</h3>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <p className="text-sm text-gray-500">الإيرادات</p>
                                  <p className="text-xl font-bold text-green-600">{stats.paidPayments.toLocaleString()} ر.س</p>
                                </div>
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <p className="text-sm text-gray-500">المصروفات</p>
                                  <p className="text-xl font-bold text-red-600">{stats.totalExpenses.toLocaleString()} ر.س</p>
                                </div>
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <p className="text-sm text-gray-500">الديون المستحقة</p>
                                  <p className="text-xl font-bold text-orange-600">{(stats.totalDebts - stats.paidDebts).toLocaleString()} ر.س</p>
                                </div>
                                <div className="text-center p-3 bg-white rounded-lg">
                                  <p className="text-sm text-gray-500">صافي الربح</p>
                                  <p className={`text-xl font-bold ${stats.paidPayments - stats.totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {(stats.paidPayments - stats.totalExpenses).toLocaleString()} ر.س
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Lists */}
                          {element.type === 'bulletList' && (
                            <ul className="list-disc list-inside space-y-1 py-2 pr-4" style={{ color: element.color }}>
                              {(element.items || []).map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                          )}
                          {element.type === 'numberedList' && (
                            <ol className="list-decimal list-inside space-y-1 py-2 pr-4" style={{ color: element.color }}>
                              {(element.items || []).map((item, i) => <li key={i}>{item}</li>)}
                            </ol>
                          )}

                          {/* Table */}
                          {element.type === 'table' && (
                            <div className="overflow-x-auto py-2">
                              <table className="w-full text-sm border-collapse">
                                <thead>
                                  <tr style={{ backgroundColor: element.headerBg, color: element.headerColor }}>
                                    {Object.keys(dataSources[element.dataSource]?.data?.[0] || {}).map(h => (
                                      <th key={h} className="p-2 text-center font-bold" style={{ fontSize: element.fontSize }}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {(dataSources[element.dataSource]?.data || []).slice(0, element.maxRows || 10).map((row, i) => (
                                    <tr key={i} className={element.zebra && i % 2 === 1 ? 'bg-gray-50' : ''}>
                                      {Object.values(row).map((v, j) => (
                                        <td key={j} className={`p-2 text-center ${element.showBorders ? 'border border-gray-200' : ''}`} style={{ fontSize: element.fontSize }}>{v}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <p className="text-xs text-gray-400 mt-2 text-center">
                                {Math.min(element.maxRows || 10, dataSources[element.dataSource]?.data?.length || 0)} من {dataSources[element.dataSource]?.data?.length || 0} سجل
                              </p>
                            </div>
                          )}

                          {/* Signature */}
                          {element.type === 'signature' && (
                            <div className={`py-6 ${element.position === 'center' ? 'text-center' : element.position === 'right' ? 'text-right' : 'text-left'}`}>
                              {element.showLine && <div className="w-48 border-b-2 border-gray-400 mb-2 inline-block" />}
                              <p className="font-bold text-lg">{element.name || element.label}</p>
                              {element.title && <p className="text-gray-500">{element.title}</p>}
                              {element.showStamp && <p className="text-xs text-gray-400 mt-2">[مكان الختم]</p>}
                              {element.showDate && <p className="text-xs text-gray-400 mt-1">التاريخ: ___/___/______</p>}
                            </div>
                          )}

                          {/* Multi Signature */}
                          {element.type === 'multiSignature' && (
                            <div className="py-6 flex justify-around">
                              {(element.signatures || []).map((sig, i) => (
                                <div key={i} className="text-center">
                                  <div className="w-32 border-b-2 border-gray-400 mb-2 mx-auto" />
                                  <p className="font-bold">{sig.name || 'التوقيع'}</p>
                                  {sig.title && <p className="text-sm text-gray-500">{sig.title}</p>}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Highlight / Box */}
                          {(element.type === 'highlight' || element.type === 'box') && (
                            <div className="py-2">
                              <div className="p-4 rounded-lg" style={{ backgroundColor: element.bgColor, borderColor: element.borderColor, borderWidth: 1, borderStyle: 'solid' }}>
                                <span style={{ color: element.textColor }}>{element.icon} {element.content}</span>
                              </div>
                            </div>
                          )}

                          {/* Image */}
                          {element.type === 'image' && element.src && (
                            <div style={{ textAlign: element.align }} className="py-2">
                              <img src={element.src} alt="" style={{ width: element.width, display: 'inline-block' }} className="rounded" />
                              {element.caption && <p className="text-sm text-gray-500 mt-1">{element.caption}</p>}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ==================== Properties Panel ==================== */}
          <div className="w-80 bg-white border-r flex flex-col shadow-lg">
            <div className="p-4 border-b bg-gradient-to-r from-gray-50 to-white">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <FiSettings className="w-4 h-4 text-indigo-600" />
                خصائص العنصر
              </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              {selectedElement && !previewMode ? (
                <div className="space-y-4">
                  {(() => {
                    const element = elements.find(el => el.id === selectedElement);
                    if (!element) return null;
                    const tool = toolboxItems.find(t => t.type === element.type);

                    return (
                      <>
                        <div className={`p-3 rounded-xl border ${tool?.bgClass || 'bg-gray-50'} border-gray-200`}>
                          <div className="flex items-center gap-2">
                            {tool?.icon && <tool.icon className={`w-5 h-5 ${tool?.textClass || 'text-gray-600'}`} />}
                            <span className="font-medium text-gray-800">{tool?.label || element.type}</span>
                          </div>
                        </div>

                        {/* Text Properties */}
                        {['header', 'subheader', 'text', 'sectionTitle'].includes(element.type) && (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">المحتوى</label>
                              <textarea value={element.content} onChange={e => updateElement(element.id, { content: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm resize-none" rows={3} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">حجم الخط</label>
                                <input type="number" value={element.fontSize} onChange={e => updateElement(element.id, { fontSize: parseInt(e.target.value) })}
                                  className="w-full px-3 py-2 border rounded-lg text-sm" min={10} max={72} />
                              </div>
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">اللون</label>
                                <input type="color" value={element.color} onChange={e => updateElement(element.id, { color: e.target.value })}
                                  className="w-full h-10 rounded-lg cursor-pointer border" />
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200">
                                <input type="checkbox" checked={element.bold} onChange={e => updateElement(element.id, { bold: e.target.checked })} className="rounded" />
                                <span className="text-sm font-bold">B</span>
                              </label>
                              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200">
                                <input type="checkbox" checked={element.italic} onChange={e => updateElement(element.id, { italic: e.target.checked })} className="rounded" />
                                <span className="text-sm italic">I</span>
                              </label>
                              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg cursor-pointer hover:bg-gray-200">
                                <input type="checkbox" checked={element.underline} onChange={e => updateElement(element.id, { underline: e.target.checked })} className="rounded" />
                                <span className="text-sm underline">U</span>
                              </label>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">المحاذاة</label>
                              <div className="flex gap-1">
                                {['right', 'center', 'left'].map(align => (
                                  <button key={align} onClick={() => updateElement(element.id, { align })}
                                    className={`flex-1 p-2.5 rounded-lg border-2 transition ${element.align === align ? 'bg-indigo-100 border-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
                                    {align === 'right' ? <FiAlignRight className="mx-auto" /> : align === 'center' ? <FiAlignCenter className="mx-auto" /> : <FiAlignLeft className="mx-auto" />}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}

                        {/* Table Properties */}
                        {element.type === 'table' && (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">مصدر البيانات</label>
                              <select value={element.dataSource} onChange={e => updateElement(element.id, { dataSource: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm">
                                {Object.entries(dataSources).map(([key, source]) => (
                                  <option key={key} value={key}>{source.name} ({source.data.length})</option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">لون الترويسة</label>
                                <input type="color" value={element.headerBg} onChange={e => updateElement(element.id, { headerBg: e.target.value })}
                                  className="w-full h-10 rounded-lg cursor-pointer border" />
                              </div>
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">لون النص</label>
                                <input type="color" value={element.headerColor} onChange={e => updateElement(element.id, { headerColor: e.target.value })}
                                  className="w-full h-10 rounded-lg cursor-pointer border" />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">الحد الأقصى للصفوف (0 = الكل)</label>
                              <input type="number" value={element.maxRows} onChange={e => updateElement(element.id, { maxRows: parseInt(e.target.value) })}
                                className="w-full px-3 py-2 border rounded-lg text-sm" min={0} />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">حجم الخط</label>
                              <input type="number" value={element.fontSize || 11} onChange={e => updateElement(element.id, { fontSize: parseInt(e.target.value) })}
                                className="w-full px-3 py-2 border rounded-lg text-sm" min={8} max={16} />
                            </div>
                            <div className="flex flex-wrap gap-3">
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={element.showBorders} onChange={e => updateElement(element.id, { showBorders: e.target.checked })} className="rounded" />
                                <span className="text-sm">حدود</span>
                              </label>
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={element.zebra} onChange={e => updateElement(element.id, { zebra: e.target.checked })} className="rounded" />
                                <span className="text-sm">تلوين متناوب</span>
                              </label>
                            </div>
                          </>
                        )}

                        {/* Signature Properties */}
                        {element.type === 'signature' && (
                          <>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">الاسم</label>
                              <input type="text" value={element.name} onChange={e => updateElement(element.id, { name: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="اسم الموقع" />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">المسمى الوظيفي</label>
                              <input type="text" value={element.title} onChange={e => updateElement(element.id, { title: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="المدير العام" />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">الموضع</label>
                              <select value={element.position} onChange={e => updateElement(element.id, { position: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm">
                                <option value="left">يسار</option>
                                <option value="center">وسط</option>
                                <option value="right">يمين</option>
                              </select>
                            </div>
                            <div className="flex flex-wrap gap-3">
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={element.showLine} onChange={e => updateElement(element.id, { showLine: e.target.checked })} className="rounded" />
                                <span className="text-sm">خط التوقيع</span>
                              </label>
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={element.showStamp} onChange={e => updateElement(element.id, { showStamp: e.target.checked })} className="rounded" />
                                <span className="text-sm">مكان الختم</span>
                              </label>
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={element.showDate} onChange={e => updateElement(element.id, { showDate: e.target.checked })} className="rounded" />
                                <span className="text-sm">التاريخ</span>
                              </label>
                            </div>
                          </>
                        )}

                        {/* Summary Properties */}
                        {(element.type === 'summary' || element.type === 'statsCards') && (
                          <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">إظهار:</label>
                            {[
                              { key: 'showDrivers', label: '👥 السائقين' },
                              { key: 'showVehicles', label: '🚗 المركبات' },
                              { key: 'showPayments', label: '💰 المدفوعات' },
                              { key: 'showDebts', label: '📊 الديون' },
                              { key: 'showExpenses', label: '💸 المصروفات' }
                            ].map(item => (
                              <label key={item.key} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg hover:bg-gray-100">
                                <input type="checkbox" checked={element[item.key] !== false} onChange={e => updateElement(element.id, { [item.key]: e.target.checked })} className="rounded" />
                                <span className="text-sm">{item.label}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {/* Date Properties */}
                        {element.type === 'date' && (
                          <>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">البادئة</label>
                              <input type="text" value={element.prefix} onChange={e => updateElement(element.id, { prefix: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="التاريخ: " />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">التنسيق</label>
                              <select value={element.format} onChange={e => updateElement(element.id, { format: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm">
                                <option value="full">كامل (مع اليوم)</option>
                                <option value="short">مختصر</option>
                              </select>
                            </div>
                            <label className="flex items-center gap-2">
                              <input type="checkbox" checked={element.showTime} onChange={e => updateElement(element.id, { showTime: e.target.checked })} className="rounded" />
                              <span className="text-sm">إظهار الوقت</span>
                            </label>
                          </>
                        )}

                        {/* Spacer Properties */}
                        {element.type === 'spacer' && (
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">الارتفاع: {element.height}px</label>
                            <input type="range" value={element.height} onChange={e => updateElement(element.id, { height: parseInt(e.target.value) })}
                              className="w-full" min={10} max={150} />
                          </div>
                        )}

                        {/* Divider Properties */}
                        {element.type === 'divider' && (
                          <>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">اللون</label>
                              <input type="color" value={element.color} onChange={e => updateElement(element.id, { color: e.target.value })}
                                className="w-full h-10 rounded-lg cursor-pointer border" />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">السماكة: {element.thickness}px</label>
                              <input type="range" value={element.thickness} onChange={e => updateElement(element.id, { thickness: parseInt(e.target.value) })}
                                className="w-full" min={1} max={5} />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">العرض: {element.width}%</label>
                              <input type="range" value={element.width} onChange={e => updateElement(element.id, { width: parseInt(e.target.value) })}
                                className="w-full" min={20} max={100} />
                            </div>
                          </>
                        )}

                        {/* List Properties */}
                        {(element.type === 'bulletList' || element.type === 'numberedList') && (
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">العناصر (سطر لكل عنصر)</label>
                            <textarea value={(element.items || []).join('\n')}
                              onChange={e => updateElement(element.id, { items: e.target.value.split('\n').filter(i => i.trim()) })}
                              className="w-full px-3 py-2 border rounded-lg text-sm resize-none" rows={5} />
                          </div>
                        )}

                        {/* Highlight/Box Properties */}
                        {(element.type === 'highlight' || element.type === 'box') && (
                          <>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">المحتوى</label>
                              <textarea value={element.content} onChange={e => updateElement(element.id, { content: e.target.value })}
                                className="w-full px-3 py-2 border rounded-lg text-sm resize-none" rows={2} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">لون الخلفية</label>
                                <input type="color" value={element.bgColor} onChange={e => updateElement(element.id, { bgColor: e.target.value })}
                                  className="w-full h-10 rounded-lg cursor-pointer border" />
                              </div>
                              <div>
                                <label className="block text-xs text-gray-500 mb-1">لون النص</label>
                                <input type="color" value={element.textColor} onChange={e => updateElement(element.id, { textColor: e.target.value })}
                                  className="w-full h-10 rounded-lg cursor-pointer border" />
                              </div>
                            </div>
                          </>
                        )}

                        {/* Delete Button */}
                        <button onClick={() => deleteElement(element.id)}
                          className="w-full mt-4 px-4 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 flex items-center justify-center gap-2 border border-red-200 transition">
                          <FiTrash2 className="w-4 h-4" /> حذف العنصر
                        </button>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center text-gray-400 py-16">
                  <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiSettings className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="font-medium text-gray-600">{previewMode ? 'وضع المعاينة' : 'اختر عنصر'}</p>
                  <p className="text-sm text-gray-400">{previewMode ? 'أوقف المعاينة للتعديل' : 'لتعديل خصائصه'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedReportDesigner;
