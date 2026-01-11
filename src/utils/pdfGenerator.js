/**
 * Professional PDF Generator - مولد PDF احترافي
 * يدعم الترويسة والتذييل والشعار والجداول المنسقة
 */

// ==================== Configuration ====================
const DEFAULT_CONFIG = {
  companyName: 'نظام إدارة السائقين',
  companySlogan: 'إدارة احترافية لأسطول المركبات',
  currency: 'ر.س',
  dateFormat: 'ar-SA',
  primaryColor: '#0ea5e9',
  secondaryColor: '#64748b',
  accentColor: '#10b981',
  dangerColor: '#ef4444',
  warningColor: '#f59e0b'
};

// ==================== Formatters ====================
const formatDate = (date, format = 'ar-SA') => {
  if (!date) return '-';
  try {
    return new Date(date).toLocaleDateString(format, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return date;
  }
};

const formatDateTime = (date, format = 'ar-SA') => {
  if (!date) return '-';
  try {
    return new Date(date).toLocaleString(format, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return date;
  }
};

const formatCurrency = (amount, currency = 'ر.س') => {
  if (amount === null || amount === undefined) return '-';
  return `${Number(amount).toLocaleString('ar-SA')} ${currency}`;
};

const formatNumber = (num) => {
  if (num === null || num === undefined) return '-';
  return Number(num).toLocaleString('ar-SA');
};

// ==================== Column Translations ====================
const columnTranslations = {
  id: 'الرقم',
  name: 'الاسم',
  phone: 'الهاتف',
  email: 'البريد الإلكتروني',
  status: 'الحالة',
  created_at: 'تاريخ الإنشاء',
  updated_at: 'تاريخ التحديث',
  driver_name: 'اسم السائق',
  driver_phone: 'هاتف السائق',
  vehicle_plate: 'رقم اللوحة',
  vehicle_brand: 'ماركة المركبة',
  vehicle_model: 'موديل المركبة',
  plate_number: 'رقم اللوحة',
  brand: 'الماركة',
  model: 'الموديل',
  year: 'السنة',
  color: 'اللون',
  mileage: 'المسافة المقطوعة',
  amount: 'المبلغ',
  total_amount: 'المبلغ الإجمالي',
  paid_amount: 'المبلغ المدفوع',
  remaining_amount: 'المبلغ المتبقي',
  payment_date: 'تاريخ الدفع',
  due_date: 'تاريخ الاستحقاق',
  payment_type: 'نوع الدفع',
  description: 'الوصف',
  notes: 'ملاحظات',
  expiry_date: 'تاريخ الانتهاء',
  start_date: 'تاريخ البداية',
  end_date: 'تاريخ النهاية',
  cost: 'التكلفة',
  type: 'النوع',
  category: 'التصنيف',
  license_number: 'رقم الرخصة',
  license_expiry: 'انتهاء الرخصة',
  national_id: 'رقم الهوية',
  insurance_company: 'شركة التأمين',
  policy_number: 'رقم الوثيقة',
  company: 'الشركة',
  maintenance_date: 'تاريخ الصيانة',
  next_maintenance: 'الصيانة القادمة',
  total_payments: 'إجمالي المدفوعات',
  total_debt: 'إجمالي الديون',
  debt_paid: 'الديون المسددة',
  active: 'نشط',
  inactive: 'غير نشط',
  pending: 'معلق',
  paid: 'مدفوع',
  overdue: 'متأخر',
  completed: 'مكتمل',
  cancelled: 'ملغي'
};

const translateColumn = (key) => columnTranslations[key] || key.replace(/_/g, ' ');

const translateStatus = (status) => {
  const statusMap = {
    active: 'نشط',
    inactive: 'غير نشط',
    pending: 'معلق',
    paid: 'مدفوع',
    overdue: 'متأخر',
    completed: 'مكتمل',
    cancelled: 'ملغي',
    available: 'متاح',
    assigned: 'مخصص',
    maintenance: 'صيانة',
    suspended: 'موقوف',
    expired: 'منتهي',
    warning: 'تحذير',
    urgent: 'عاجل'
  };
  return statusMap[status] || status;
};

// ==================== Status Colors ====================
const getStatusColor = (status) => {
  const colors = {
    active: '#10b981',
    paid: '#10b981',
    completed: '#10b981',
    available: '#10b981',
    inactive: '#6b7280',
    pending: '#f59e0b',
    warning: '#f59e0b',
    overdue: '#ef4444',
    expired: '#ef4444',
    urgent: '#ef4444',
    cancelled: '#6b7280',
    suspended: '#ef4444',
    maintenance: '#3b82f6',
    assigned: '#8b5cf6'
  };
  return colors[status] || '#6b7280';
};

// ==================== PDF Styles ====================
const getStyles = (config = {}) => {
  const { primaryColor = '#0ea5e9' } = config;
  
  return `
    @page { 
      size: A4 landscape; 
      margin: 15mm; 
    }
    
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
      .page-break { page-break-before: always; }
    }
    
    * { 
      box-sizing: border-box; 
      margin: 0; 
      padding: 0; 
    }
    
    body { 
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif; 
      direction: rtl; 
      padding: 0;
      color: #1f2937; 
      font-size: 11px;
      line-height: 1.5;
      background: white;
    }
    
    .page {
      padding: 20px;
      min-height: 100vh;
    }
    
    /* Header Styles */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      background: linear-gradient(135deg, ${primaryColor}15 0%, ${primaryColor}05 100%);
      border-radius: 12px;
      border-bottom: 3px solid ${primaryColor};
      margin-bottom: 20px;
    }
    
    .header-right {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    
    .logo {
      width: 60px;
      height: 60px;
      border-radius: 10px;
      object-fit: contain;
      background: white;
      padding: 5px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .company-info h1 {
      color: ${primaryColor};
      font-size: 20px;
      font-weight: 700;
      margin-bottom: 2px;
    }
    
    .company-info .slogan {
      color: #64748b;
      font-size: 11px;
    }
    
    .header-left {
      text-align: left;
    }
    
    .report-title {
      font-size: 16px;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 5px;
    }
    
    .report-date {
      font-size: 10px;
      color: #64748b;
    }
    
    /* Summary Cards */
    .summary-section {
      margin-bottom: 20px;
    }
    
    .summary-title {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      margin-bottom: 10px;
      padding-bottom: 5px;
      border-bottom: 2px solid ${primaryColor}30;
    }
    
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 10px;
    }
    
    .summary-card {
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      border-radius: 10px;
      padding: 12px 15px;
      text-align: center;
      border: 1px solid #e2e8f0;
      transition: transform 0.2s;
    }
    
    .summary-card.highlight {
      background: linear-gradient(135deg, ${primaryColor}10 0%, ${primaryColor}05 100%);
      border-color: ${primaryColor}40;
    }
    
    .summary-card .label {
      font-size: 10px;
      color: #64748b;
      margin-bottom: 4px;
    }
    
    .summary-card .value {
      font-size: 18px;
      font-weight: 700;
      color: ${primaryColor};
    }
    
    .summary-card .sub-value {
      font-size: 9px;
      color: #94a3b8;
      margin-top: 2px;
    }
    
    /* Table Styles */
    .table-section {
      margin-bottom: 20px;
    }
    
    .table-title {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .table-title .count {
      background: ${primaryColor};
      color: white;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 10px;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    
    thead {
      background: linear-gradient(135deg, ${primaryColor} 0%, ${primaryColor}dd 100%);
    }
    
    th {
      color: white;
      font-weight: 600;
      padding: 10px 8px;
      text-align: right;
      white-space: nowrap;
      font-size: 10px;
    }
    
    td {
      padding: 8px;
      text-align: right;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }
    
    tr:nth-child(even) {
      background: #f8fafc;
    }
    
    tr:hover {
      background: ${primaryColor}08;
    }
    
    /* Status Badge */
    .status-badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 9px;
      font-weight: 600;
      text-align: center;
    }
    
    .status-active, .status-paid, .status-completed, .status-available {
      background: #d1fae5;
      color: #065f46;
    }
    
    .status-pending, .status-warning {
      background: #fef3c7;
      color: #92400e;
    }
    
    .status-overdue, .status-expired, .status-urgent, .status-suspended {
      background: #fee2e2;
      color: #991b1b;
    }
    
    .status-inactive, .status-cancelled {
      background: #f3f4f6;
      color: #4b5563;
    }
    
    .status-maintenance, .status-assigned {
      background: #dbeafe;
      color: #1e40af;
    }
    
    /* Currency & Numbers */
    .currency {
      font-weight: 600;
      color: #059669;
    }
    
    .currency.negative {
      color: #dc2626;
    }
    
    .number {
      font-family: 'Courier New', monospace;
      direction: ltr;
      text-align: center;
    }
    
    /* Footer */
    .footer {
      margin-top: 30px;
      padding-top: 15px;
      border-top: 2px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    
    .footer-right {
      text-align: right;
    }
    
    .footer-center {
      text-align: center;
      flex: 1;
    }
    
    .footer-left {
      text-align: left;
    }
    
    .footer-text {
      font-size: 9px;
      color: #94a3b8;
    }
    
    .signature-section {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      gap: 40px;
    }
    
    .signature-box {
      flex: 1;
      text-align: center;
    }
    
    .signature-line {
      border-top: 1px solid #cbd5e1;
      margin-top: 40px;
      padding-top: 8px;
    }
    
    .signature-name {
      font-weight: 600;
      color: #374151;
      font-size: 11px;
    }
    
    .signature-title {
      font-size: 9px;
      color: #64748b;
    }
    
    /* Stamp */
    .stamp {
      width: 80px;
      height: 80px;
      opacity: 0.7;
    }
    
    /* Page Number */
    .page-number {
      position: fixed;
      bottom: 10mm;
      left: 50%;
      transform: translateX(-50%);
      font-size: 9px;
      color: #94a3b8;
    }
    
    /* Charts placeholder */
    .chart-section {
      margin: 20px 0;
      padding: 20px;
      background: #f8fafc;
      border-radius: 12px;
      text-align: center;
    }
    
    .chart-placeholder {
      height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #94a3b8;
      font-size: 12px;
    }
  `;
};

// ==================== PDF Generator Class ====================
class PDFGenerator {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // تحديث الإعدادات
  setConfig(config) {
    this.config = { ...this.config, ...config };
  }

  // تنسيق قيمة الخلية
  formatCellValue(value, key) {
    if (value === null || value === undefined) return '-';
    
    // تنسيق التواريخ
    if (key.includes('date') || key.includes('expiry') || key === 'created_at' || key === 'updated_at') {
      return formatDate(value);
    }
    
    // تنسيق المبالغ
    if (key.includes('amount') || key === 'cost' || key === 'price' || key.includes('total')) {
      return formatCurrency(value, this.config.currency);
    }
    
    // تنسيق الحالات
    if (key === 'status' || key === 'payment_type') {
      return translateStatus(value);
    }
    
    // تنسيق الأرقام
    if (typeof value === 'number') {
      return formatNumber(value);
    }
    
    return value;
  }

  // إنشاء خلية الحالة
  createStatusCell(status) {
    const translatedStatus = translateStatus(status);
    const statusClass = `status-${status}`;
    return `<span class="status-badge ${statusClass}">${translatedStatus}</span>`;
  }

  // إنشاء الترويسة
  createHeader(title, subtitle = '') {
    const { companyName, companySlogan, logo } = this.config;
    const now = new Date();
    
    return `
      <div class="header">
        <div class="header-right">
          ${logo ? `<img src="${logo}" alt="Logo" class="logo" />` : ''}
          <div class="company-info">
            <h1>${companyName}</h1>
            <p class="slogan">${companySlogan}</p>
          </div>
        </div>
        <div class="header-left">
          <div class="report-title">${title}</div>
          ${subtitle ? `<div class="report-date">${subtitle}</div>` : ''}
          <div class="report-date">
            تاريخ التقرير: ${formatDateTime(now)}
          </div>
        </div>
      </div>
    `;
  }

  // إنشاء قسم الملخص
  createSummary(stats, title = 'ملخص التقرير') {
    if (!stats || Object.keys(stats).length === 0) return '';
    
    const cards = Object.entries(stats)
      .filter(([_, value]) => typeof value !== 'object')
      .map(([key, value], index) => {
        const isHighlight = index < 2;
        let displayValue = value;
        
        // تنسيق القيم
        if (key.includes('amount') || key.includes('cost') || key.includes('total') && typeof value === 'number') {
          displayValue = formatCurrency(value, this.config.currency);
        } else if (typeof value === 'number') {
          displayValue = formatNumber(value);
        }
        
        return `
          <div class="summary-card ${isHighlight ? 'highlight' : ''}">
            <div class="label">${translateColumn(key)}</div>
            <div class="value">${displayValue}</div>
          </div>
        `;
      }).join('');
    
    return `
      <div class="summary-section">
        <div class="summary-title">${title}</div>
        <div class="summary-grid">${cards}</div>
      </div>
    `;
  }

  // إنشاء الجدول
  createTable(data, options = {}) {
    if (!data || data.length === 0) {
      return '<div class="table-section"><p style="text-align:center;color:#94a3b8;padding:40px;">لا توجد بيانات</p></div>';
    }

    const { 
      title = 'البيانات', 
      columns = null, 
      excludeColumns = ['id', 'created_at', 'updated_at'],
      maxRows = 100
    } = options;

    // تحديد الأعمدة
    let headers = columns || Object.keys(data[0]).filter(key => !excludeColumns.includes(key));
    
    // تحديد عدد الصفوف
    const displayData = data.slice(0, maxRows);
    const hasMore = data.length > maxRows;

    // إنشاء رأس الجدول
    const headerRow = headers.map(key => `<th>${translateColumn(key)}</th>`).join('');

    // إنشاء صفوف البيانات
    const bodyRows = displayData.map(row => {
      const cells = headers.map(key => {
        let value = row[key];
        
        // معالجة خاصة للحالات
        if (key === 'status') {
          return `<td>${this.createStatusCell(value)}</td>`;
        }
        
        // معالجة المبالغ
        if (key.includes('amount') || key === 'cost') {
          const formattedValue = this.formatCellValue(value, key);
          const isNegative = value < 0;
          return `<td class="currency ${isNegative ? 'negative' : ''}">${formattedValue}</td>`;
        }
        
        return `<td>${this.formatCellValue(value, key)}</td>`;
      }).join('');
      
      return `<tr>${cells}</tr>`;
    }).join('');

    return `
      <div class="table-section">
        <div class="table-title">
          ${title}
          <span class="count">${data.length} سجل</span>
        </div>
        <table>
          <thead><tr>${headerRow}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
        ${hasMore ? `<p style="text-align:center;color:#94a3b8;font-size:10px;margin-top:10px;">يتم عرض أول ${maxRows} سجل من أصل ${data.length}</p>` : ''}
      </div>
    `;
  }

  // إنشاء التذييل
  createFooter(options = {}) {
    const { 
      showSignature = false, 
      signatureName = '', 
      signatureTitle = '',
      showStamp = false,
      stampUrl = '',
      footerText = ''
    } = options;

    const { companyName } = this.config;
    const year = new Date().getFullYear();

    let signatureSection = '';
    if (showSignature) {
      signatureSection = `
        <div class="signature-section">
          <div class="signature-box">
            <div class="signature-line">
              <div class="signature-name">${signatureName || 'التوقيع'}</div>
              ${signatureTitle ? `<div class="signature-title">${signatureTitle}</div>` : ''}
            </div>
          </div>
          ${showStamp && stampUrl ? `
            <div class="signature-box">
              <img src="${stampUrl}" alt="Stamp" class="stamp" />
            </div>
          ` : ''}
        </div>
      `;
    }

    return `
      ${signatureSection}
      <div class="footer">
        <div class="footer-right">
          <p class="footer-text">${footerText || `${companyName} - جميع الحقوق محفوظة © ${year}`}</p>
        </div>
        <div class="footer-center">
          <p class="footer-text">تم إنشاء هذا التقرير آلياً</p>
        </div>
        <div class="footer-left">
          <p class="footer-text">صفحة 1</p>
        </div>
      </div>
    `;
  }

  // توليد PDF كامل
  generate(options) {
    const {
      title,
      subtitle = '',
      data,
      stats = null,
      tableOptions = {},
      footerOptions = {},
      orientation = 'landscape'
    } = options;

    const styles = getStyles(this.config);
    const header = this.createHeader(title, subtitle);
    const summary = this.createSummary(stats);
    const table = this.createTable(data, tableOptions);
    const footer = this.createFooter(footerOptions);

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>${styles}</style>
      </head>
      <body>
        <div class="page">
          ${header}
          ${summary}
          ${table}
          ${footer}
        </div>
      </body>
      </html>
    `;

    return html;
  }

  // فتح نافذة الطباعة
  print(options) {
    const html = this.generate(options);
    
    const printWindow = window.open('', '_blank', 'width=1200,height=800');
    if (!printWindow) {
      alert('يرجى السماح بالنوافذ المنبثقة لطباعة التقرير');
      return false;
    }
    
    printWindow.document.write(html);
    printWindow.document.close();
    
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 500);
    };
    
    return true;
  }

  // تصدير كـ HTML (للحفظ أو المعاينة)
  exportHTML(options) {
    const html = this.generate(options);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${options.title || 'report'}_${new Date().toISOString().split('T')[0]}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }
}

// ==================== Export Functions ====================
export const createPDFGenerator = (config) => new PDFGenerator(config);

export const generateProfessionalPDF = (options) => {
  const generator = new PDFGenerator(options.config || {});
  return generator.print(options);
};

export const exportProfessionalPDF = (options) => {
  const generator = new PDFGenerator(options.config || {});
  return generator.exportHTML(options);
};

// تصدير سريع
export const quickPDF = (data, title, stats = null) => {
  const generator = new PDFGenerator();
  return generator.print({
    title,
    data,
    stats,
    tableOptions: { title: 'البيانات' }
  });
};

export default PDFGenerator;
