// دالة طباعة التقارير المخصصة
export const printCustomReport = (data, columns, title, settings = null) => {
  const savedSettings = settings || JSON.parse(localStorage.getItem('reportSettings') || '{}');
  const branding = JSON.parse(localStorage.getItem('branding') || '{}');
  
  const {
    header = {}, stamp = {}, signature = {}, footer = {}, table = {}, colors = {},
    margins = { top: 20, right: 20, bottom: 20, left: 20 },
    paper = { size: 'A4', orientation: 'portrait' }
  } = savedSettings;

  const companyName = branding.company_name || 'اسم الشركة';
  const logo = branding.logo || header.logo?.url || '';
  const today = new Date().toLocaleDateString('ar-SA');

  const printWindow = window.open('', '_blank');
  if (!printWindow) { alert('يرجى السماح بالنوافذ المنبثقة'); return; }

  const getPosition = (pos) => {
    if (pos?.includes('left')) return 'left: 30px;';
    if (pos?.includes('right')) return 'right: 30px;';
    return 'left: 50%; transform: translateX(-50%);';
  };

  const tableRows = data.map((row, i) => `
    <tr style="background: ${i % 2 === 0 ? table.rowBg || '#fff' : table.altRowBg || '#f9fafb'}">
      ${columns.map(col => `<td style="padding: ${table.cellPadding || 8}px; border: ${table.showBorders !== false ? `1px solid ${table.borderColor || '#e5e7eb'}` : 'none'}">${row[col.key] || '-'}</td>`).join('')}
    </tr>
  `).join('');

  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
@page{size:${paper.size} ${paper.orientation};margin:${margins.top}px ${margins.right}px ${margins.bottom}px ${margins.left}px}
body{font-family:'Cairo',sans-serif;direction:rtl;color:${colors.text||'#1f2937'};line-height:1.6}
.header{${header.show===false?'display:none;':''}background:${header.backgroundColor||'#fff'};${header.borderBottom?`border-bottom:2px solid ${header.borderColor||'#e5e7eb'};`:''}padding:${header.padding||20}px;margin-bottom:20px}
.logo{text-align:${header.logo?.position||'right'};margin-bottom:10px}
.logo img{height:${header.logo?.size||80}px;max-width:200px}
.company{text-align:${header.companyName?.position||'center'};font-size:${header.companyName?.fontSize||24}px;font-weight:bold;color:${colors.primary||'#3b82f6'}}
.title{text-align:center;font-size:${header.reportTitle?.fontSize||18}px;font-weight:bold;margin:10px 0;color:${colors.text||'#1f2937'}}
.date{text-align:${header.date?.position||'left'};font-size:${header.date?.fontSize||12}px;color:#666}
table{width:100%;border-collapse:collapse;margin:20px 0}
th{background:${table.headerBg||'#3b82f6'};color:${table.headerColor||'#fff'};padding:${table.cellPadding||8}px;font-size:${table.headerFontSize||12}px;border:${table.showBorders!==false?`1px solid ${table.borderColor||'#e5e7eb'}`:'none'}}
td{font-size:${table.rowFontSize||11}px}
.stamp-signature{position:relative;min-height:120px;margin-top:40px;page-break-inside:avoid}
.stamp{${stamp.show===false?'display:none;':''}position:absolute;${getPosition(stamp.position)}bottom:0;opacity:${stamp.opacity||0.8};transform:rotate(${stamp.rotation||0}deg)}
.stamp img{width:${stamp.size||100}px}
.signature{${signature.show===false?'display:none;':''}position:absolute;${getPosition(signature.position)}bottom:0;text-align:center}
.sig-line{width:${signature.lineWidth||150}px;border-bottom:1px solid #000;margin:10px auto}
.footer{${footer.show===false?'display:none;':''}background:${footer.backgroundColor||'#f9fafb'};${footer.borderTop?'border-top:1px solid #e5e7eb;':''}padding:${footer.padding||15}px;text-align:${footer.position||'center'};font-size:${footer.fontSize||10}px;margin-top:30px}
@media print{.no-print{display:none}}
</style></head><body>
<div class="header">
  ${header.logo?.show!==false&&logo?`<div class="logo"><img src="${logo}" alt="Logo"></div>`:''}
  ${header.companyName?.show!==false?`<div class="company">${companyName}</div>`:''}
  <div class="title">${title}</div>
  ${header.date?.show!==false?`<div class="date">التاريخ: ${today}</div>`:''}
</div>
<table><thead><tr>${columns.map(c=>`<th>${c.label}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table>
<div class="stamp-signature">
  ${stamp.show!==false&&stamp.image?`<div class="stamp"><img src="${stamp.image}" alt="Stamp"></div>`:''}
  ${signature.show!==false?`<div class="signature"><div>${signature.label||'التوقيع'}</div>${signature.showLine!==false?'<div class="sig-line"></div>':''}<div>${signature.name||''}</div><div style="font-size:10px;color:#666">${signature.title||''}</div></div>`:''}
</div>
<div class="footer">${footer.text||''}${footer.showPageNumber?'<span style="margin:0 10px">|</span>صفحة 1':''}${footer.showDate?`<span style="margin:0 10px">|</span>${today}`:''}</div>
<script>window.onload=()=>{window.print();}</script>
</body></html>`;

  printWindow.document.write(html);
  printWindow.document.close();
};

// تصدير الإعدادات الافتراضية
export const getDefaultReportSettings = () => ({
  header: { show: true, logo: { show: true, position: 'right', size: 80 }, companyName: { show: true, position: 'center', fontSize: 24 }, reportTitle: { show: true, fontSize: 18 }, date: { show: true, position: 'left' }, backgroundColor: '#ffffff', borderBottom: true, borderColor: '#e5e7eb', padding: 20 },
  stamp: { show: true, position: 'bottom-left', image: '', size: 100, opacity: 0.8, rotation: -15 },
  signature: { show: true, position: 'bottom-right', label: 'التوقيع', name: '', title: '', showLine: true, lineWidth: 150 },
  footer: { show: true, text: 'جميع الحقوق محفوظة', position: 'center', fontSize: 10, showPageNumber: true, showDate: true, backgroundColor: '#f9fafb', borderTop: true, padding: 15 },
  table: { headerBg: '#3b82f6', headerColor: '#ffffff', headerFontSize: 12, rowBg: '#ffffff', altRowBg: '#f9fafb', rowFontSize: 11, borderColor: '#e5e7eb', showBorders: true, cellPadding: 8 },
  colors: { primary: '#3b82f6', secondary: '#6b7280', success: '#10b981', warning: '#f59e0b', danger: '#ef4444', text: '#1f2937' },
  margins: { top: 20, right: 20, bottom: 20, left: 20 },
  paper: { size: 'A4', orientation: 'portrait' }
});