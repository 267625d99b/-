const mysql = require('mysql2/promise');
require('dotenv').config();

const upgradePaymentsTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري ترقية جدول المدفوعات...\n');

    // إضافة أعمدة جديدة لجدول payments
    const columnsToAdd = [
      { name: 'vehicle_id', sql: 'ALTER TABLE payments ADD COLUMN vehicle_id INT NULL AFTER driver_name' },
      { name: 'payment_method', sql: 'ALTER TABLE payments ADD COLUMN payment_method VARCHAR(50) NULL AFTER paid_date' },
      { name: 'notes', sql: 'ALTER TABLE payments ADD COLUMN notes TEXT NULL AFTER payment_method' },
      { name: 'driver_phone', sql: 'ALTER TABLE payments ADD COLUMN driver_phone VARCHAR(20) NULL AFTER driver_name' },
      { name: 'contract_id', sql: 'ALTER TABLE payments ADD COLUMN contract_id INT NULL AFTER vehicle_id' },
      { name: 'contract_type', sql: "ALTER TABLE payments ADD COLUMN contract_type ENUM('rental', 'ownership', 'other') NULL AFTER contract_id" },
    ];

    for (const col of columnsToAdd) {
      try {
        await connection.query(col.sql);
        console.log(`✅ تم إضافة عمود ${col.name}`);
      } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log(`⏭️  العمود ${col.name} موجود مسبقاً`);
        } else {
          console.log(`⚠️  خطأ في إضافة ${col.name}:`, error.message);
        }
      }
    }

    // تحديث ENUM للحالة لتشمل overdue
    try {
      await connection.query(`
        ALTER TABLE payments 
        MODIFY COLUMN status ENUM('completed', 'pending', 'failed', 'paid', 'overdue') DEFAULT 'pending'
      `);
      console.log('✅ تم تحديث أنواع الحالات');
    } catch (error) {
      console.log('⚠️  خطأ في تحديث الحالات:', error.message);
    }

    // تحديث ENUM للخطة لتشمل yearly
    try {
      await connection.query(`
        ALTER TABLE payments 
        MODIFY COLUMN plan ENUM('daily', 'weekly', 'monthly', 'yearly') NOT NULL
      `);
      console.log('✅ تم تحديث أنواع الخطط');
    } catch (error) {
      console.log('⚠️  خطأ في تحديث الخطط:', error.message);
    }

    // إضافة فهرس للمركبة
    try {
      await connection.query('ALTER TABLE payments ADD INDEX idx_vehicle (vehicle_id)');
      console.log('✅ تم إضافة فهرس المركبة');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('⏭️  فهرس المركبة موجود مسبقاً');
      }
    }

    // إنشاء جدول سجل تاريخ الدفعات
    console.log('\n🔄 جاري إنشاء جدول سجل الدفعات...');
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS payment_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        payment_id INT NOT NULL,
        driver_id INT NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        paid_date DATE NOT NULL,
        payment_method VARCHAR(50) DEFAULT 'cash',
        notes TEXT,
        receipt_number VARCHAR(50),
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_payment (payment_id),
        INDEX idx_driver (driver_id),
        INDEX idx_date (paid_date),
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ تم إنشاء جدول سجل الدفعات');

    // تحديث المدفوعات المتأخرة
    console.log('\n🔄 جاري تحديث المدفوعات المتأخرة...');
    const [result] = await connection.query(`
      UPDATE payments 
      SET status = 'overdue' 
      WHERE status = 'pending' 
        AND due_date < CURRENT_DATE()
    `);
    console.log(`✅ تم تحديث ${result.affectedRows} مدفوعة متأخرة`);

    // إحصائيات
    console.log('\n📊 إحصائيات المدفوعات:');
    const [stats] = await connection.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'paid' OR status = 'completed' THEN 1 ELSE 0 END) as paid,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue
      FROM payments
    `);
    console.log(`   - إجمالي: ${stats[0].total}`);
    console.log(`   - مدفوع: ${stats[0].paid}`);
    console.log(`   - معلق: ${stats[0].pending}`);
    console.log(`   - متأخر: ${stats[0].overdue}`);

    console.log('\n🎉 تم ترقية جدول المدفوعات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

upgradePaymentsTable();
