const mysql = require('mysql2/promise');
require('dotenv').config();

const addPaymentHistoryTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      database: process.env.DB_NAME || 'driver_management'
    });

    console.log('🔄 جاري إنشاء جدول سجل المدفوعات...');

    // إنشاء جدول سجل مدفوعات الديون
    await connection.query(`
      CREATE TABLE IF NOT EXISTS debt_payment_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        debt_id INT NOT NULL,
        installment_id INT,
        amount DECIMAL(10,2) NOT NULL,
        payment_date DATE NOT NULL,
        payment_method ENUM('cash', 'bank_transfer', 'check', 'card', 'other') DEFAULT 'cash',
        reference_number VARCHAR(100),
        notes TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
        FOREIGN KEY (installment_id) REFERENCES debt_installments(id) ON DELETE SET NULL,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_debt (debt_id),
        INDEX idx_installment (installment_id),
        INDEX idx_payment_date (payment_date),
        INDEX idx_payment_method (payment_method)
      )
    `);
    console.log('✅ تم إنشاء جدول سجل مدفوعات الديون');

    // إضافة حقل طريقة الدفع لجدول أقساط الديون
    try {
      await connection.query(`
        ALTER TABLE debt_installments 
        ADD COLUMN payment_method ENUM('cash', 'bank_transfer', 'check', 'card', 'other') DEFAULT NULL AFTER paid_date
      `);
      console.log('✅ تم إضافة حقل طريقة الدفع لجدول الأقساط');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل payment_method موجود مسبقاً في جدول الأقساط');
      } else {
        throw e;
      }
    }

    // إضافة حقل رقم المرجع لجدول أقساط الديون
    try {
      await connection.query(`
        ALTER TABLE debt_installments 
        ADD COLUMN reference_number VARCHAR(100) DEFAULT NULL AFTER payment_method
      `);
      console.log('✅ تم إضافة حقل رقم المرجع لجدول الأقساط');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل reference_number موجود مسبقاً في جدول الأقساط');
      } else {
        throw e;
      }
    }

    console.log('\n🎉 تم إنشاء جدول سجل المدفوعات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

addPaymentHistoryTable();
