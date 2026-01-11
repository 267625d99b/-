import * as XLSX from 'xlsx';
import { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, AlignmentType, BorderStyle, WidthType, HeadingLevel, Header, Footer, PageNumber } from 'docx';
import { saveAs } from 'file-saver';

// ==================== Helper Functions ====================
const downloadBlob = (blob, filename) => {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const getDateString = () => new Date().toISOString().split('T')[0];

export const formatNumber = (num) => {
  if (num === null || num === undefined) return '-';
  return Number(num).toLocaleString('ar-SA');
};

export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '-';
  return `${Number(amount).toLocaleString('ar-SA')} ر.س`;
};

// ==================== CSV Export ====================
export const exportToCSV = (data, filename) => {
  if (!data || data.length === 0) { alert('لا توجد بيانات للتصدير'); return; }
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(h => {
      let v = row[h]; if (v === null || v === undefined) v = '';
      if (typeof v === 'string' && (v.includes(',') || v.includes('"') || v.includes('\n'))) v = `"${v.replace(/"/g, '""')}"`;
      return v;
    }).join(','))
  ].join('\n');
  downloadBlob(new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' }), `${filename}_${getDateString()}.csv`);
};

// ==================== JSON Export ====================
export const exportToJSON = (data, filename) => {
  if (!data || data.length === 0) { alert('لا توجد بيانات للتصدير'); return; }
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${filename}_${getDateString()}.json`);
};


// ==================== Excel Export (XLSX) ====================
export const exportToExcel = (data, filename, sheetName = 'البيانات') => {
  if (!data || data.length === 0) { alert('لا توجد بيانات للتصدير'); return; }
  
  try {
    console.log('بدء تصدير Excel...', data.length, 'سجل');
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    
    // تعيين عرض الأعمدة
    const headers = Object.keys(data[0]);
    ws['!cols'] = headers.map(h => ({ wch: Math.max(String(h).length * 2, 15) }));
    
    XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31)); // Excel limit 31 chars
    XLSX.writeFile(wb, `${filename}_${getDateString()}.xlsx`);
    console.log('✅ تم تصدير Excel بنجاح');
  } catch (error) {
    console.error('❌ خطأ في تصدير Excel:', error);
    alert('خطأ في تصدير Excel: ' + error.message);
    // Fallback to HTML Excel
    exportToExcelHTML(data, filename);
  }
};

// Excel HTML Fallback
const exportToExcelHTML = (data, filename) => {
  const headers = Object.keys(data[0]);
  let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">';
  html += '<head><meta charset="utf-8"><style>table{border-collapse:collapse;direction:rtl}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#0ea5e9;color:white}</style></head><body><table>';
  html += '<tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr>';
  data.forEach(row => { html += '<tr>' + headers.map(h => `<td>${row[h] || ''}</td>`).join('') + '</tr>'; });
  html += '</table></body></html>';
  downloadBlob(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' }), `${filename}_${getDateString()}.xls`);
};

// Multi-sheet Excel
export const exportToExcelMultiSheet = (sheets, filename) => {
  try {
    const wb = XLSX.utils.book_new();
    Object.entries(sheets).forEach(([name, data]) => {
      if (data?.length > 0) {
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = Object.keys(data[0]).map(h => ({ wch: Math.max(String(h).length * 2, 15) }));
        XLSX.utils.book_append_sheet(wb, ws, name.substring(0, 31));
      }
    });
    XLSX.writeFile(wb, `${filename}_${getDateString()}.xlsx`);
  } catch (error) {
    console.error('خطأ:', error);
    alert('خطأ في تصدير الملف');
  }
};


// ==================== PDF Export ====================
import { createPDFGenerator } from './pdfGenerator';

export const exportToPDF = (data, title, filename, options = {}) => {
  if (!data || data.length === 0) { alert('لا توجد بيانات للتصدير'); return; }

  const { 
    subtitle = '', 
    companyName = 'نظام إدارة السائقين', 
    companySlogan = 'إدارة احترافية لأسطول المركبات',
    orientation = 'landscape', 
    summary = null,
    logo = '',
    primaryColor = '#0ea5e9',
    showSignature = false,
    signatureName = '',
    signatureTitle = ''
  } = options;

  // استخدام المولد الاحترافي
  const generator = createPDFGenerator({
    companyName,
    companySlogan,
    logo,
    primaryColor
  });

  return generator.print({
    title,
    subtitle,
    data,
    stats: summary,
    tableOptions: { title: 'البيانات' },
    footerOptions: {
      showSignature,
      signatureName,
      signatureTitle
    },
    orientation
  });
};

// تصدير PDF احترافي مع خيارات متقدمة
export const exportProfessionalPDF = (options) => {
  const { data, title, stats, config = {} } = options;
  
  if (!data || data.length === 0) { 
    alert('لا توجد بيانات للتصدير'); 
    return; 
  }

  const generator = createPDFGenerator(config);
  return generator.print({
    title,
    data,
    stats,
    ...options
  });
};

// طباعة مباشرة
export const printData = (data, title, options = {}) => exportToPDF(data, title, '', options);

// تصدير تقرير مخصص
export const exportCustomReport = (config) => {
  const { title, data, summary = {}, filename, format = 'pdf' } = config;
  if (format === 'excel') exportToExcel(data, filename);
  else if (format === 'csv') exportToCSV(data, filename);
  else if (format === 'word') exportToWord(data, title, filename);
  else exportToPDF(data, title, filename, { summary });
};


// ==================== Word Export (DOCX) ====================
export const exportToWord = async (data, title, filename, options = {}) => {
  if (!data || data.length === 0) { 
    alert('لا توجد بيانات للتصدير'); 
    return; 
  }

  const { 
    companyName = 'نظام إدارة السائقين',
    subtitle = '',
    showLogo = false,
    logoUrl = '',
    showStamp = false,
    stampUrl = '',
    signatureName = '',
    signatureTitle = '',
    footerText = 'جميع الحقوق محفوظة',
    summary = null
  } = options;

  try {
    const headers = Object.keys(data[0]);
    const dateStr = new Date().toLocaleDateString('ar-SA');
    const timeStr = new Date().toLocaleTimeString('ar-SA');

    // إنشاء صفوف الجدول
    const tableRows = [];
    
    // صف الترويسة
    tableRows.push(
      new TableRow({
        tableHeader: true,
        children: headers.map(header => 
          new TableCell({
            shading: { fill: '0ea5e9' },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: header.replace(/_/g, ' '),
                    bold: true,
                    color: 'FFFFFF',
                    size: 22,
                    font: 'Arial'
                  })
                ]
              })
            ],
            width: { size: Math.floor(100 / headers.length), type: WidthType.PERCENTAGE }
          })
        )
      })
    );

    // صفوف البيانات
    data.forEach((row, index) => {
      tableRows.push(
        new TableRow({
          children: headers.map(header => 
            new TableCell({
              shading: { fill: index % 2 === 0 ? 'FFFFFF' : 'F8FAFC' },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(row[header] ?? '-'),
                      size: 20,
                      font: 'Arial'
                    })
                  ]
                })
              ]
            })
          )
        })
      );
    });

    // إنشاء الجدول
    const table = new Table({
      rows: tableRows,
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        left: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        right: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' }
      }
    });

    // محتوى المستند
    const docChildren = [
      // العنوان الرئيسي
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: companyName,
            bold: true,
            size: 36,
            color: '0369A1',
            font: 'Arial'
          })
        ]
      }),
      
      // عنوان التقرير
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: title,
            bold: true,
            size: 32,
            color: '1F2937',
            font: 'Arial'
          })
        ]
      }),

      // التاريخ
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [
          new TextRun({
            text: `تاريخ التقرير: ${dateStr} - ${timeStr}`,
            size: 20,
            color: '64748B',
            font: 'Arial'
          })
        ]
      })
    ];

    // إضافة الملخص إذا وجد
    if (summary && Object.keys(summary).length > 0) {
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 200, after: 200 },
          children: [
            new TextRun({
              text: '═══════════ ملخص التقرير ═══════════',
              bold: true,
              size: 24,
              color: '0EA5E9',
              font: 'Arial'
            })
          ]
        })
      );

      Object.entries(summary).forEach(([label, value]) => {
        docChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `${label}: `,
                bold: true,
                size: 22,
                font: 'Arial'
              }),
              new TextRun({
                text: String(value),
                size: 22,
                color: '0EA5E9',
                font: 'Arial'
              })
            ]
          })
        );
      });

      docChildren.push(
        new Paragraph({ spacing: { after: 300 }, children: [] })
      );
    }

    // إضافة الجدول
    docChildren.push(table);

    // إضافة عدد السجلات
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 300 },
        children: [
          new TextRun({
            text: `إجمالي السجلات: ${data.length}`,
            size: 20,
            color: '64748B',
            font: 'Arial'
          })
        ]
      })
    );

    // إضافة التوقيع إذا وجد
    if (signatureName || signatureTitle) {
      docChildren.push(
        new Paragraph({ spacing: { before: 600 }, children: [] }),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [
            new TextRun({
              text: '________________________',
              size: 22,
              font: 'Arial'
            })
          ]
        }),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [
            new TextRun({
              text: signatureName || 'التوقيع',
              bold: true,
              size: 22,
              font: 'Arial'
            })
          ]
        })
      );
      
      if (signatureTitle) {
        docChildren.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: signatureTitle,
                size: 20,
                color: '64748B',
                font: 'Arial'
              })
            ]
          })
        );
      }
    }

    // إنشاء المستند
    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720
            }
          }
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: companyName,
                    size: 18,
                    color: '94A3B8',
                    font: 'Arial'
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${footerText} © ${new Date().getFullYear()} | صفحة `,
                    size: 16,
                    color: '94A3B8',
                    font: 'Arial'
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: '94A3B8'
                  }),
                  new TextRun({
                    text: ' من ',
                    size: 16,
                    color: '94A3B8',
                    font: 'Arial'
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: '94A3B8'
                  })
                ]
              })
            ]
          })
        },
        children: docChildren
      }]
    });

    // تصدير الملف
    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${filename}_${getDateString()}.docx`);
    
    console.log('✅ تم تصدير Word بنجاح');
    return true;
  } catch (error) {
    console.error('❌ خطأ في تصدير Word:', error);
    alert('خطأ في تصدير Word: ' + error.message);
    return false;
  }
};

// تصدير Word مع خيارات متقدمة
export const exportToWordAdvanced = async (config) => {
  const { 
    data, 
    title, 
    filename,
    sections = [], // أقسام متعددة
    charts = [],   // رسوم بيانية (كصور)
    ...options 
  } = config;
  
  return exportToWord(data, title, filename, options);
};
