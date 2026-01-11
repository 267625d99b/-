const mysql = require('mysql2/promise');
require('dotenv').config();

const updateDebtsTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      database: process.env.DB_NAME || 'driver_management'
    });

    console.log('🔄 جاري تحديث جدول الديون...');

    // إضافة حقل نوع الدين
    try {
      await connection.query(`
        ALTER TABLE debts 
        ADD COLUMN debt_type ENUM('advance', 'loan', 'violation', 'maintenance', 'insurance', 'fuel', 'other') DEFAULT 'other' AFTER driver_name
      `);
      console.log('✅ تم إضافة حقل نوع الدين (debt_type)');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل debt_type موجود مسبقاً');
      } else {
        throw e;
      }
    }

    // إضافة حقل المركبة
    try {
      await connection.query(`
        ALTER TABLE debts 
        ADD COLUMN vehicle_id INT NULL AFTER debt_type
      `);
      console.log('✅ تم إضافة حقل المركبة (vehicle_id)');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل vehicle_id موجود مسبقاً');
      } else {
        throw e;
      }
    }

    // إضافة حقل اسم المركبة
    try {
      await connection.query(`
        ALTER TABLE debts 
        ADD COLUMN vehicle_plate VARCHAR(50) NULL AFTER vehicle_id
      `);
      console.log('✅ تم إضافة حقل لوحة المركبة (vehicle_plate)');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل vehicle_plate موجود مسبقاً');
      } else {
        throw e;
      }
    }

    // إضافة حقل الدفعة المقدمة
    try {
      await connection.query(`
        ALTER TABLE debts 
        ADD COLUMN down_payment DECIMAL(10,2) DEFAULT 0 AFTER total_debt
      `);
      console.log('✅ تم إضافة حقل الدفعة المقدمة (down_payment)');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('⚠️ حقل down_payment موجود مسبقاً');
      } else {
        throw e;
      }
    }

    // إضافة Foreign Key للمركبة
    try {
      await connection.query(`
        ALTER TABLE debts 
        ADD CONSTRAINT fk_debts_vehicle 
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
      `);
      console.log('✅ تم إضافة العلاقة مع جدول المركبات');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME' || e.code === 'ER_FK_DUP_NAME') {
        console.log('⚠️ العلاقة موجودة مسبقاً');
      } else {
        console.log('⚠️ تعذر إضافة العلاقة:', e.message);
      }
    }

    // إضافة index للمركبة
    try {
      await connection.query(`
        ALTER TABLE debts ADD INDEX idx_vehicle (vehicle_id)
      `);
      console.log('✅ تم إضافة index للمركبة');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('⚠️ Index موجود مسبقاً');
      }
    }

    // إضافة index لنوع الدين
    try {
      await connection.query(`
        ALTER TABLE debts ADD INDEX idx_debt_type (debt_type)
      `);
      console.log('✅ تم إضافة index لنوع الدين');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('⚠️ Index موجود مسبقاً');
      }
    }

    console.log('\n🎉 تم تحديث جدول الديون بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

updateDebtsTable();
