const mysql = require('mysql2/promise');
require('dotenv').config();

const checkBranding = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔍 فحص جدول الهوية البصرية...\n');

    const [rows] = await connection.query('SELECT * FROM branding_settings');
    
    if (rows.length === 0) {
      console.log('❌ لا توجد بيانات في جدول branding_settings');
    } else {
      const data = rows[0];
      console.log('✅ البيانات موجودة:\n');
      console.log('📌 اسم الشركة (عربي):', data.company_name);
      console.log('📌 اسم الشركة (إنجليزي):', data.company_name_en);
      console.log('📌 الشعار:', data.company_slogan);
      console.log('📌 الشعار (Logo):', data.logo ? '✅ موجود (' + data.logo.substring(0, 50) + '...)' : '❌ غير موجود');
      console.log('📌 الختم (Stamp):', data.stamp ? '✅ موجود (' + data.stamp.substring(0, 50) + '...)' : '❌ غير موجود');
      console.log('📌 العلامة المائية:', data.watermark ? '✅ موجودة (' + data.watermark.substring(0, 50) + '...)' : '❌ غير موجودة');
      console.log('📌 اللون الرئيسي:', data.primary_color);
      console.log('📌 اللون الثانوي:', data.secondary_color);
      console.log('📌 لون التمييز:', data.accent_color);
      console.log('📌 ترويسة الطباعة:', data.print_header || '(فارغ)');
      console.log('📌 تذييل الطباعة:', data.print_footer || '(فارغ)');
      console.log('📌 إظهار العلامة المائية:', data.show_watermark ? 'نعم' : 'لا');
      console.log('📌 إظهار الختم:', data.show_stamp ? 'نعم' : 'لا');
    }

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

checkBranding();
