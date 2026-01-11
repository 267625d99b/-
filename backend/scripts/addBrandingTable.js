const mysql = require('mysql2/promise');
require('dotenv').config();

const addBrandingTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري إنشاء جدول الهوية البصرية...\n');

    // إنشاء جدول branding_settings
    await connection.query(`
      CREATE TABLE IF NOT EXISTS branding_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        
        -- الهوية الأساسية
        company_name VARCHAR(200) DEFAULT 'نظام إدارة السائقين',
        company_name_en VARCHAR(200) DEFAULT 'Driver Management System',
        company_slogan VARCHAR(500) DEFAULT 'إدارة احترافية لأسطولك',
        
        -- الصور (Base64 أو URLs)
        logo LONGTEXT,
        logo_dark LONGTEXT,
        favicon LONGTEXT,
        stamp LONGTEXT,
        watermark LONGTEXT,
        
        -- الألوان
        primary_color VARCHAR(20) DEFAULT '#2563eb',
        secondary_color VARCHAR(20) DEFAULT '#7c3aed',
        accent_color VARCHAR(20) DEFAULT '#10b981',
        
        -- إعدادات الطباعة
        print_header TEXT,
        print_footer TEXT DEFAULT 'شكراً لتعاملكم معنا',
        show_watermark BOOLEAN DEFAULT TRUE,
        show_stamp BOOLEAN DEFAULT TRUE,
        watermark_opacity DECIMAL(3,2) DEFAULT 0.10,
        
        -- إعدادات الواجهة
        dark_mode BOOLEAN DEFAULT FALSE,
        font_size ENUM('small', 'medium', 'large') DEFAULT 'medium',
        sidebar_style ENUM('default', 'compact', 'expanded') DEFAULT 'default',
        
        -- قوالب
        report_template ENUM('modern', 'classic', 'minimal', 'professional') DEFAULT 'modern',
        receipt_template ENUM('default', 'compact', 'detailed') DEFAULT 'default',
        
        -- التواريخ
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ تم إنشاء جدول branding_settings');

    // إضافة سجل افتراضي إذا لم يكن موجوداً
    const [existing] = await connection.query('SELECT id FROM branding_settings LIMIT 1');
    if (existing.length === 0) {
      await connection.query(`
        INSERT INTO branding_settings (company_name, primary_color, secondary_color, accent_color)
        VALUES ('نظام إدارة السائقين', '#2563eb', '#7c3aed', '#10b981')
      `);
      console.log('✅ تم إضافة الإعدادات الافتراضية');
    } else {
      console.log('⏭️  الإعدادات موجودة مسبقاً');
    }

    console.log('\n🎉 تم إنشاء جدول الهوية البصرية بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

addBrandingTable();
