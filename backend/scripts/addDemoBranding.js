const mysql = require('mysql2/promise');
require('dotenv').config();

// شعار SVG بسيط (Base64)
const demoLogo = `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjYwIiB2aWV3Qm94PSIwIDAgMjAwIDYwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgogIDxkZWZzPgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJncmFkIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMyNTYzZWI7c3RvcC1vcGFjaXR5OjEiIC8+CiAgICAgIDxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzdjM2FlZDtzdG9wLW9wYWNpdHk6MSIgLz4KICAgIDwvbGluZWFyR3JhZGllbnQ+CiAgPC9kZWZzPgogIDxyZWN0IHg9IjUiIHk9IjEwIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI4IiBmaWxsPSJ1cmwoI2dyYWQpIi8+CiAgPHBhdGggZD0iTTE1IDMwIEwyNSAyMCBMMzUgMzAgTDI1IDQwIFoiIGZpbGw9IndoaXRlIi8+CiAgPGNpcmNsZSBjeD0iMjUiIGN5PSIzMCIgcj0iNCIgZmlsbD0idXJsKCNncmFkKSIvPgogIDx0ZXh0IHg9IjU1IiB5PSIzNSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iIzFmMjkzNyI+2LDZiNmCINin2YTYrtmK2KfZhDwvdGV4dD4KICA8dGV4dCB4PSI1NSIgeT0iNTAiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMCIgZmlsbD0iIzY0NzQ4YiI+2YTYpdiv2KfYsdipINin2YTYo9iz2LfZiNmEPC90ZXh0Pgo8L3N2Zz4=`;

// ختم دائري SVG (Base64)
const demoStamp = `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPGNpcmNsZSBjeD0iNzUiIGN5PSI3NSIgcj0iNzAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzI1NjNlYiIgc3Ryb2tlLXdpZHRoPSI0Ii8+CiAgPGNpcmNsZSBjeD0iNzUiIGN5PSI3NSIgcj0iNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzI1NjNlYiIgc3Ryb2tlLXdpZHRoPSIyIi8+CiAgPGNpcmNsZSBjeD0iNzUiIGN5PSI3NSIgcj0iMjUiIGZpbGw9IiMyNTYzZWIiIG9wYWNpdHk9IjAuMSIvPgogIDxwYXRoIGQ9Ik02NSA3NSBMODI1IDY1IEw4NSA3NSBMNzUgODUgWiIgZmlsbD0iIzI1NjNlYiIvPgogIDx0ZXh0IHg9Ijc1IiB5PSI0MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEyIiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iIzI1NjNlYiI+4piFINi02LHZg9ipINiw2YjZgiDYp9mE2K7Zitin2YQg4piFPC90ZXh0PgogIDx0ZXh0IHg9Ijc1IiB5PSIxMTUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMCIgZmlsbD0iIzI1NjNlYiI+2YXYudiq2YXYryDZiNmF2LPYrNmEPC90ZXh0PgogIDx0ZXh0IHg9Ijc1IiB5PSIxMjgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSI4IiBmaWxsPSIjNjQ3NDhiIj7Ysy5YLjEyMzQ1Njc4OTwvdGV4dD4KPC9zdmc+`;

// علامة مائية SVG (Base64)
const demoWatermark = `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDMwMCAxMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHRleHQgeD0iMTUwIiB5PSI0MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjMyIiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iIzI1NjNlYiIgb3BhY2l0eT0iMC4xNSI+2LDZiNmCINin2YTYrtmK2KfZhDwvdGV4dD4KICA8dGV4dCB4PSIxNTAiIHk9IjcwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2NDc0OGIiIG9wYWNpdHk9IjAuMTUiPkRob3VxIEFsLUtoYXlhbCBDb21wYW55PC90ZXh0Pgo8L3N2Zz4=`;

const addDemoBranding = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🎨 جاري إضافة الهوية البصرية التجريبية...\n');

    // التحقق من وجود الجدول
    const [tables] = await connection.query(`SHOW TABLES LIKE 'branding_settings'`);
    if (tables.length === 0) {
      console.log('⚠️ جدول branding_settings غير موجود، جاري إنشاؤه...');
      await connection.query(`
        CREATE TABLE branding_settings (
          id INT PRIMARY KEY AUTO_INCREMENT,
          company_name VARCHAR(200) DEFAULT 'نظام إدارة السائقين',
          company_name_en VARCHAR(200) DEFAULT 'Driver Management System',
          company_slogan VARCHAR(500),
          logo LONGTEXT,
          logo_dark LONGTEXT,
          favicon LONGTEXT,
          stamp LONGTEXT,
          watermark LONGTEXT,
          primary_color VARCHAR(20) DEFAULT '#2563eb',
          secondary_color VARCHAR(20) DEFAULT '#7c3aed',
          accent_color VARCHAR(20) DEFAULT '#10b981',
          print_header TEXT,
          print_footer TEXT,
          show_watermark BOOLEAN DEFAULT TRUE,
          show_stamp BOOLEAN DEFAULT TRUE,
          watermark_opacity DECIMAL(3,2) DEFAULT 0.10,
          dark_mode BOOLEAN DEFAULT FALSE,
          font_size VARCHAR(20) DEFAULT 'medium',
          sidebar_style VARCHAR(20) DEFAULT 'default',
          report_template VARCHAR(20) DEFAULT 'modern',
          receipt_template VARCHAR(20) DEFAULT 'default',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
    }

    // حذف البيانات القديمة
    await connection.query('DELETE FROM branding_settings');

    // إضافة البيانات التجريبية
    await connection.query(`
      INSERT INTO branding_settings (
        company_name,
        company_name_en,
        company_slogan,
        logo,
        stamp,
        watermark,
        primary_color,
        secondary_color,
        accent_color,
        print_header,
        print_footer,
        show_watermark,
        show_stamp,
        watermark_opacity,
        dark_mode,
        font_size,
        report_template,
        receipt_template
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      'شركة ذوق الخيال',
      'Dhouq Al-Khayal Company',
      'الريادة في إدارة الأساطيل والنقل',
      demoLogo,
      demoStamp,
      demoWatermark,
      '#2563eb',
      '#7c3aed', 
      '#10b981',
      'شركة ذوق الخيال لإدارة الأساطيل | س.ت: 1234567890 | الرقم الضريبي: 300000000000003',
      'شكراً لتعاملكم معنا | للاستفسارات: 0500000000 | info@dhouq-alkhayal.com',
      true,
      true,
      0.15,
      false,
      'medium',
      'modern',
      'detailed'
    ]);

    console.log('✅ تم إضافة الهوية البصرية التجريبية بنجاح!\n');
    console.log('📋 البيانات المضافة:');
    console.log('   • اسم الشركة: شركة ذوق الخيال');
    console.log('   • الشعار: ✅ مضاف');
    console.log('   • الختم: ✅ مضاف');
    console.log('   • العلامة المائية: ✅ مضافة');
    console.log('   • اللون الرئيسي: #2563eb (أزرق)');
    console.log('   • اللون الثانوي: #7c3aed (بنفسجي)');
    console.log('   • لون التمييز: #10b981 (أخضر)');
    console.log('\n🎉 يمكنك الآن رؤية الهوية البصرية في الإعدادات!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

addDemoBranding();
