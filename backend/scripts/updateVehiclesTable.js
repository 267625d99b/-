const mysql = require('mysql2/promise');
require('dotenv').config();

const updateVehiclesTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري تحديث جدول المركبات...');

    const newColumns = [
      { name: 'vin', type: 'VARCHAR(17)', comment: 'رقم الشاصي' },
      { name: 'fuel_type', type: "ENUM('petrol', 'diesel', 'hybrid', 'electric')", comment: 'نوع الوقود' },
      { name: 'engine_size', type: 'VARCHAR(20)', comment: 'سعة المحرك' },
      { name: 'transmission', type: "ENUM('automatic', 'manual')", comment: 'ناقل الحركة' },
      { name: 'seats', type: 'INT', comment: 'عدد المقاعد' },
      { name: 'purchase_date', type: 'DATE', comment: 'تاريخ الشراء' },
      { name: 'purchase_price', type: 'DECIMAL(10,2)', comment: 'سعر الشراء' },
      { name: 'notes', type: 'TEXT', comment: 'ملاحظات' }
    ];

    for (const column of newColumns) {
      try {
        await connection.query(`ALTER TABLE vehicles ADD COLUMN ${column.name} ${column.type}`);
        console.log(`✅ تم إضافة حقل: ${column.name} (${column.comment})`);
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log(`⏭️ الحقل موجود مسبقاً: ${column.name}`);
        } else {
          console.error(`❌ خطأ في إضافة ${column.name}:`, err.message);
        }
      }
    }

    // تحديث حقل image ليدعم الصور الكبيرة
    try {
      await connection.query(`ALTER TABLE vehicles MODIFY COLUMN image MEDIUMTEXT`);
      console.log('✅ تم تحديث حقل image إلى MEDIUMTEXT');
    } catch (err) {
      console.log('⚠️ تحذير:', err.message);
    }

    console.log('\n🎉 تم تحديث جدول المركبات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

updateVehiclesTable();
