const mysql = require('mysql2/promise');
require('dotenv').config();

const updateVehiclesTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      database: process.env.DB_NAME || 'driver_management'
    });

    console.log('🔄 جاري تحديث جدول المركبات...');

    const columns = [
      { name: 'image', type: 'LONGTEXT' },
      { name: 'vin', type: 'VARCHAR(50)' },
      { name: 'fuel_type', type: 'VARCHAR(20) DEFAULT "petrol"' },
      { name: 'engine_size', type: 'VARCHAR(20)' },
      { name: 'transmission', type: 'VARCHAR(20) DEFAULT "automatic"' },
      { name: 'seats', type: 'INT DEFAULT 5' },
      { name: 'purchase_date', type: 'DATE' },
      { name: 'purchase_price', type: 'DECIMAL(12,2)' },
      { name: 'notes', type: 'TEXT' },
      { name: 'color', type: 'VARCHAR(50)' },
    ];

    for (const col of columns) {
      try {
        await connection.query(`ALTER TABLE vehicles ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ تم إضافة عمود: ${col.name}`);
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log(`⏭️ العمود موجود مسبقاً: ${col.name}`);
        } else {
          console.error(`❌ خطأ في إضافة ${col.name}:`, err.message);
        }
      }
    }

    // تحديث عمود image إذا كان موجود لكن بنوع صغير
    try {
      await connection.query(`ALTER TABLE vehicles MODIFY COLUMN image LONGTEXT`);
      console.log('✅ تم تحديث نوع عمود image إلى LONGTEXT');
    } catch (err) {
      console.log('⏭️ عمود image بالنوع الصحيح');
    }

    console.log('\n🎉 تم تحديث جدول المركبات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

updateVehiclesTable();
