const { pool } = require('../config/database');

// أسماء عربية
const firstNames = ['محمد', 'أحمد', 'علي', 'حسن', 'حسين', 'عبدالله', 'عبدالرحمن', 'خالد', 'سعد', 'فهد', 'عمر', 'يوسف', 'إبراهيم', 'عبدالعزيز', 'سلطان'];
const lastNames = ['العتيبي', 'الدوسري', 'القحطاني', 'الشمري', 'الحربي', 'المطيري', 'العنزي', 'الزهراني', 'الغامدي', 'الشهري'];

// أنواع المركبات
const carBrands = ['تويوتا', 'هيونداي', 'نيسان', 'كيا', 'شيفروليه'];
const carModels = {
  'تويوتا': ['كامري', 'كورولا', 'يارس'],
  'هيونداي': ['النترا', 'سوناتا', 'اكسنت'],
  'نيسان': ['التيما', 'سنترا', 'ماكسيما'],
  'كيا': ['اوبتيما', 'سيراتو', 'ريو'],
  'شيفروليه': ['ماليبو', 'كروز', 'تاهو']
};

function generatePhone() {
  const prefix = ['050', '053', '054', '055', '056'];
  return prefix[Math.floor(Math.random() * prefix.length)] + Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
}

function generatePlateNumber() {
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  const letter1 = letters[Math.floor(Math.random() * letters.length)];
  const letter2 = letters[Math.floor(Math.random() * letters.length)];
  const letter3 = letters[Math.floor(Math.random() * letters.length)];
  const numbers = Math.floor(Math.random() * 9000) + 1000;
  return `${letter1} ${letter2} ${letter3} ${numbers}`;
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function generate500Drivers() {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    console.log('🚀 بدء إضافة 500 سائق مع مركباتهم ومدفوعاتهم...\n');
    
    for (let i = 1; i <= 500; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${firstName} ${lastName}`;
      const phone = generatePhone();
      const email = `driver${i}@example.com`;
      const licenseNumber = '2' + Math.floor(Math.random() * 99999999).toString().padStart(8, '0');
      const brand = carBrands[Math.floor(Math.random() * carBrands.length)];
      
      // إضافة السائق
      const [driverResult] = await connection.query(
        `INSERT INTO drivers (name, phone, email, license_number, license_expiry, status, vehicle, join_date, rating) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          phone,
          email,
          licenseNumber,
          formatDate(new Date(2025, 11, 31)),
          'active',
          brand,
          formatDate(randomDate(new Date(2023, 0, 1), new Date(2024, 11, 31))),
          (Math.random() * 2 + 3).toFixed(2)
        ]
      );
      
      const driverId = driverResult.insertId;
      
      // إضافة مركبة
      const model = carModels[brand][Math.floor(Math.random() * carModels[brand].length)];
      const year = 2018 + Math.floor(Math.random() * 7);
      const plateNumber = generatePlateNumber();
      
      await connection.query(
        `INSERT INTO vehicles (plate_number, make, model, year, status, assigned_driver) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [plateNumber, brand, model, year, 'active', driverId]
      );
      
      // إضافة 3 مدفوعات
      const paymentPlans = ['daily', 'weekly', 'monthly'];
      const plan = paymentPlans[Math.floor(Math.random() * paymentPlans.length)];
      const amounts = { daily: 50, weekly: 300, monthly: 1000 };
      const amount = amounts[plan];
      
      for (let j = 0; j < 3; j++) {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() - (30 - j * 10));
        const status = j < 2 ? 'completed' : 'pending';
        const paidDate = status === 'completed' ? formatDate(dueDate) : null;
        
        await connection.query(
          `INSERT INTO payments (driver_id, driver_name, amount, plan, status, due_date, paid_date) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [driverId, name, amount, plan, status, formatDate(dueDate), paidDate]
        );
      }
      
      // طباعة التقدم
      if (i % 50 === 0) {
        console.log(`✅ تم إضافة ${i} سائق...`);
      }
    }
    
    await connection.commit();
    
    console.log('\n🎉 تم إضافة 500 سائق بنجاح!');
    console.log('\n📊 ملخص البيانات:');
    console.log('   ✅ 500 سائق');
    console.log('   ✅ 500 مركبة');
    console.log('   ✅ 1500 مدفوعة');
    console.log('\n🚀 يمكنك الآن تصفح النظام!');
    
  } catch (error) {
    await connection.rollback();
    console.error('❌ خطأ:', error);
    throw error;
  } finally {
    connection.release();
    process.exit(0);
  }
}

generate500Drivers();
