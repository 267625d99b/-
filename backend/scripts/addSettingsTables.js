const { pool } = require('../config/database');

async function addSettingsTables() {
  try {
    console.log('إنشاء جداول الإعدادات...');

    // جدول إعدادات النظام
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        -- إعدادات الشركة
        company_name VARCHAR(255) DEFAULT 'شركتي',
        company_logo VARCHAR(500),
        company_address TEXT,
        commercial_register VARCHAR(50),
        tax_number VARCHAR(50),
        company_phone VARCHAR(20),
        company_email VARCHAR(100),
        -- إعدادات المدفوعات
        currency VARCHAR(10) DEFAULT 'SAR',
        payment_methods JSON,
        bank_name VARCHAR(100),
        bank_account VARCHAR(50),
        iban VARCHAR(50),
        -- إعدادات التنبيهات
        insurance_alert_days INT DEFAULT 30,
        license_alert_days INT DEFAULT 30,
        contract_alert_days INT DEFAULT 30,
        maintenance_alert_days INT DEFAULT 7,
        -- إعدادات الطباعة
        invoice_header TEXT,
        invoice_footer TEXT,
        invoice_template VARCHAR(50) DEFAULT 'default',
        -- إعدادات النظام
        date_format VARCHAR(20) DEFAULT 'ar-SA',
        timezone VARCHAR(50) DEFAULT 'Asia/Riyadh',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ تم إنشاء جدول system_settings');

    // جدول سجل النشاطات
    await pool.query(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50),
        entity_id INT,
        details JSON,
        ip_address VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    console.log('✓ تم إنشاء جدول activity_log');

    // إضافة أعمدة جديدة لجدول المستخدمين
    const columnsToAdd = [
      { name: 'name', type: 'VARCHAR(100)' },
      { name: 'phone', type: 'VARCHAR(20)' },
      { name: 'status', type: "ENUM('active', 'inactive') DEFAULT 'active'" },
      { name: 'last_login', type: 'TIMESTAMP NULL' }
    ];

    for (const col of columnsToAdd) {
      try {
        await pool.query(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✓ تم إضافة عمود ${col.name} لجدول users`);
      } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
          console.log(`- العمود ${col.name} موجود مسبقاً`);
        } else {
          console.error(`خطأ في إضافة ${col.name}:`, e.message);
        }
      }
    }

    // إدخال إعدادات افتراضية إذا لم تكن موجودة
    const [existing] = await pool.query('SELECT id FROM system_settings LIMIT 1');
    if (existing.length === 0) {
      await pool.query(`
        INSERT INTO system_settings (
          company_name, currency, payment_methods, 
          insurance_alert_days, license_alert_days, contract_alert_days
        ) VALUES (
          'نظام إدارة السائقين', 'SAR', '["cash", "bank_transfer"]',
          30, 30, 30
        )
      `);
      console.log('✓ تم إدخال الإعدادات الافتراضية');
    }

    console.log('\n✅ تم إنشاء جميع الجداول بنجاح!');
    process.exit(0);
  } catch (error) {
    console.error('❌ خطأ:', error);
    process.exit(1);
  }
}

addSettingsTables();
