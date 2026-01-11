const mysql = require('mysql2/promise');
require('dotenv').config();

const updateDriversTable = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      database: process.env.DB_NAME || 'driver_management'
    });

    console.log('🔄 جاري تحديث جدول السائقين...');

    // إضافة الأعمدة الجديدة
    const columns = [
      { name: 'national_id', type: 'VARCHAR(20)' },
      { name: 'birth_date', type: 'DATE' },
      { name: 'address', type: 'TEXT' },
      { name: 'city', type: 'VARCHAR(100)' },
      { name: 'avatar', type: 'LONGTEXT' }, // LONGTEXT لحفظ Base64
      { name: 'nationality', type: 'VARCHAR(50) DEFAULT "سعودي"' },
      { name: 'blood_type', type: 'VARCHAR(10)' },
      { name: 'notes', type: 'TEXT' },
      { name: 'emergency_contact_name', type: 'VARCHAR(100)' },
      { name: 'emergency_contact_phone', type: 'VARCHAR(20)' },
      { name: 'emergency_contact_relation', type: 'VARCHAR(50)' },
    ];

    for (const col of columns) {
      try {
        await connection.query(`ALTER TABLE drivers ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ تم إضافة عمود: ${col.name}`);
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log(`⏭️ العمود موجود مسبقاً: ${col.name}`);
        } else {
          console.error(`❌ خطأ في إضافة ${col.name}:`, err.message);
        }
      }
    }

    // تحديث عمود avatar إذا كان موجود لكن بنوع صغير
    try {
      await connection.query(`ALTER TABLE drivers MODIFY COLUMN avatar LONGTEXT`);
      console.log('✅ تم تحديث نوع عمود avatar إلى LONGTEXT');
    } catch (err) {
      console.log('⏭️ عمود avatar بالنوع الصحيح');
    }

    console.log('\n🎉 تم تحديث جدول السائقين بنجاح!');
    console.log('📝 الآن يمكنك رفع صور السائقين وستُحفظ بشكل صحيح');

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

updateDriversTable();
