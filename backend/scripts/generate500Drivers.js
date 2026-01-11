const { pool } = require('../config/database');

// أسماء عربية للسائقين
const firstNames = [
  'محمد', 'أحمد', 'علي', 'حسن', 'حسين', 'عبدالله', 'عبدالرحمن', 'خالد', 'سعد', 'فهد',
  'عمر', 'يوسف', 'إبراهيم', 'عبدالعزيز', 'سلطان', 'فيصل', 'ماجد', 'طارق', 'وليد', 'نايف',
  'بندر', 'تركي', 'مشعل', 'سعود', 'راشد', 'ناصر', 'منصور', 'صالح', 'عادل', 'كريم'
];

const lastNames = [
  'العتيبي', 'الدوسري', 'القحطاني', 'الشمري', 'الحربي', 'المطيري', 'العنزي', 'الزهراني',
  'الغامدي', 'الشهري', 'العمري', 'السبيعي', 'الجهني', 'البلوي', 'الرشيدي', 'السهلي',
  'العصيمي', 'الخالدي', 'المالكي', 'الثبيتي', 'الأحمدي', 'الفهد', 'السليمان', 'الناصر'
];

// أنواع المركبات
const carBrands = ['تويوتا', 'هيونداي', 'نيسان', 'كيا', 'شيفروليه', 'فورد', 'هوندا', 'مازدا'];
const carModels = {
  'تويوتا': ['كامري', 'كورولا', 'يارس', 'افالون', 'راف فور'],
  'هيونداي': ['النترا', 'سوناتا', 'اكسنت', 'توسان', 'كريتا'],
  'نيسان': ['التيما', 'سنترا', 'ماكسيما', 'باترول', 'اكس تريل'],
  'كيا': ['اوبتيما', 'سيراتو', 'ريو', 'سبورتاج', 'سورينتو'],
  'شيفروليه': ['ماليبو', 'كروز', 'تاهو', 'سوبربان', 'كابتيفا'],
  'فورد': ['فيوجن', 'فوكس', 'اكسبلورر', 'اكسبيديشن', 'ايدج'],
  'هوندا': ['اكورد', 'سيفيك', 'سيتي', 'سي ار في', 'بايلوت'],
  'مازدا': ['مازدا 3', 'مازدا 6', 'سي اكس 5', 'سي اكس 9', 'مازدا 2']
};

const colors = ['أبيض', 'أسود', 'فضي', 'رمادي', 'أزرق', 'أحمر', 'بني', 'ذهبي'];
const cities = ['الرياض', 'جدة', 'مكة', 'المدينة', 'الدمام', 'الخبر', 'الطائف', 'تبوك', 'أبها', 'جازان'];

// دالة لتوليد رقم جوال عشوائي
function generatePhone() {
  const prefix = ['050', '053', '054', '055', '056', '058', '059'];
  return prefix[Math.floor(Math.random() * prefix.length)] + 
         Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
}

// دالة لتوليد رقم لوحة
function generatePlateNumber() {
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];
  const letter1 = letters[Math.floor(Math.random() * letters.length)];
  const letter2 = letters[Math.floor(Math.random() * letters.length)];
  const letter3 = letters[Math.floor(Math.random() * letters.length)];
  const numbers = Math.floor(Math.random() * 9000) + 1000;
  return `${letter1} ${letter2} ${letter3} ${numbers}`;
}

// دالة لتوليد تاريخ عشوائي
function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// دالة لتنسيق التاريخ
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

async function generate500Drivers() {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    console.log('🚀 بدء إضافة 500 سائق مع بياناتهم الكاملة...\n');
    
    for (let i = 1; i <= 500; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${firstName} ${lastName}`;
      const phone = generatePhone();
      const email = `driver${i}@example.com`;
      const licenseNumber = '2' + Math.floor(Math.random() * 99999999).toString().padStart(8, '0');
      const vehicle = `${carBrands[Math.floor(Math.random() * carBrands.length)]}`;
      
      // إضافة السائق
      const [driverResult] = await connection.query(
        `INSERT INTO drivers (name, phone, email, license_number, license_expiry, status, vehicle, join_date, rating) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          phone,
          email,
          licenseNumber,
          formatDate(new Date(2025, 11, 31)), // 31 ديسمبر 2025
          'active',
          vehicle,
          formatDate(randomDate(new Date(2023, 0, 1), new Date(2024, 11, 31))),
          (Math.random() * 2 + 3).toFixed(2) // تقييم بين 3.00 و 5.00
        ]
      );
      
      const driverId = driverResult.insertId;
      
      // إضافة مركبة للسائق
      const brand = carBrands[Math.floor(Math.random() * carBrands.length)];
      const model = carModels[brand][Math.floor(Math.random() * carModels[brand].length)];
      const year = 2018 + Math.floor(Math.random() * 7); // 2018-2024
      const color = colors[Math.floor(Math.random() * colors.length)];
      const plateNumber = generatePlateNumber();
      
      const [vehicleResult] = await connection.query(
        `INSERT INTO vehicles (plate_number, make, model, year, status, assigned_driver) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [plateNumber, brand, model, year, 'active', driverId]
      );
      
      const vehicleId = vehicleResult.insertId;
      
      // إضافة مدفوعات (3 مدفوعات لكل سائق)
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
      
      // إضافة دين (50% من السائقين لديهم ديون)
      if (Math.random() > 0.5) {
        const totalDebt = (Math.floor(Math.random() * 20) + 5) * 1000; // 5000-25000
        const paidAmount = Math.floor(totalDebt * (Math.random() * 0.6)); // 0-60% مدفوع
        const remainingAmount = totalDebt - paidAmount;
        const installmentCount = Math.floor(Math.random() * 8) + 4; // 4-12 قسط
        const installmentAmount = Math.ceil(totalDebt / installmentCount);
        
        const [debtResult] = await connection.query(
          `INSERT INTO debts (driver_id, driver_name, total_debt, paid_amount, remaining_amount, status, due_date, created_date, notes) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            driverId,
            name,
            totalDebt,
            paidAmount,
            remainingAmount,
            remainingAmount === 0 ? 'paid' : (paidAmount > 0 ? 'partial' : 'active'),
            formatDate(new Date(2025, 11, 31)),
            formatDate(randomDate(new Date(2024, 0, 1), new Date(2024, 5, 30))),
            'دين شخصي'
          ]
        );
        
        const debtId = debtResult.insertId;
        
        // إضافة أقساط الدين
        const paidInstallments = Math.floor(paidAmount / installmentAmount);
        for (let k = 1; k <= installmentCount; k++) {
          const dueDate = new Date(2024, 6 + k, 1);
          const isPaid = k <= paidInstallments;
          
          await connection.query(
            `INSERT INTO debt_installments (debt_id, month, amount, due_date, status, paid_date) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              debtId,
              k,
              installmentAmount,
              formatDate(dueDate),
              isPaid ? 'paid' : 'pending',
              isPaid ? formatDate(dueDate) : null
            ]
          );
        }
      }
      
      // إضافة عقد تمليك (30% من السائقين)
      if (Math.random() > 0.7) {
        const totalPrice = (Math.floor(Math.random() * 40) + 30) * 1000; // 30000-70000
        const downPayment = Math.floor(totalPrice * 0.2); // 20% دفعة مقدمة
        const paidAmount = downPayment + Math.floor((totalPrice - downPayment) * Math.random() * 0.7);
        const remainingAmount = totalPrice - paidAmount;
        const monthlyInstallment = 2000;
        const installmentPeriod = Math.ceil((totalPrice - downPayment) / monthlyInstallment);
        
        await connection.query(
          `INSERT INTO ownership_vehicles (contract_number, driver_id, driver_name, vehicle_id, vehicle_plate, vehicle_type, 
           total_price, down_payment, paid_amount, remaining_amount, monthly_installment, installment_period, 
           start_date, end_date, completion_percentage, status, notes) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `OWN-${String(i).padStart(4, '0')}`,
            driverId,
            name,
            vehicleId,
            plateNumber,
            `${brand} ${model} ${year}`,
            totalPrice,
            downPayment,
            paidAmount,
            remainingAmount,
            monthlyInstallment,
            installmentPeriod,
            formatDate(randomDate(new Date(2024, 0, 1), new Date(2024, 6, 1))),
            formatDate(new Date(2024 + Math.ceil(installmentPeriod / 12), 11, 31)),
            Math.floor((paidAmount / totalPrice) * 100),
            remainingAmount === 0 ? 'completed' : 'active',
            'عقد تمليك مركبة'
          ]
        );
      }
      
      // إضافة مصروفات (2-3 مصروفات لكل سائق)
      const expenseCount = Math.floor(Math.random() * 2) + 2;
      const expenseCategories = ['fuel', 'maintenance', 'fine', 'other'];
      
      for (let j = 0; j < expenseCount; j++) {
        const category = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
        const amounts = { fuel: [100, 200, 300], maintenance: [300, 500, 800], fine: [150, 300, 500], other: [50, 100, 200] };
        const amount = amounts[category][Math.floor(Math.random() * amounts[category].length)];
        
        const expenseNumber = `EXP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        await connection.query(
          `INSERT INTO expenses (expense_number, driver_id, vehicle_id, amount, category, description, expense_date, payment_method) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            expenseNumber,
            driverId,
            vehicleId,
            amount,
            category,
            `مصروف ${category}`,
            formatDate(randomDate(new Date(2024, 9, 1), new Date())),
            Math.random() > 0.5 ? 'cash' : 'card'
          ]
        );
        // انتظار صغير لتجنب تكرار expense_number
        await new Promise(resolve => setTimeout(resolve, 2));
      }
      
      // إضافة صيانة (1-3 سجلات صيانة)
      const maintenanceCount = Math.floor(Math.random() * 3) + 1;
      const maintenanceTypes = ['oil_change', 'tire_change', 'brake_service', 'general_checkup', 'ac_service'];
      const maintenanceDescriptions = {
        oil_change: 'تغيير زيت المحرك',
        tire_change: 'تغيير الإطارات',
        brake_service: 'صيانة الفرامل',
        general_checkup: 'فحص دوري شامل',
        ac_service: 'صيانة المكيف'
      };
      
      for (let j = 0; j < maintenanceCount; j++) {
        const type = maintenanceTypes[Math.floor(Math.random() * maintenanceTypes.length)];
        const cost = (Math.floor(Math.random() * 8) + 2) * 100; // 200-1000
        
        await connection.query(
          `INSERT INTO maintenance (vehicle_id, maintenance_type, description, cost, maintenance_date, next_maintenance_date, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            vehicleId,
            type,
            maintenanceDescriptions[type],
            cost,
            formatDate(randomDate(new Date(2024, 6, 1), new Date())),
            formatDate(new Date(2025, Math.floor(Math.random() * 6) + 6, 1)),
            'completed'
          ]
        );
      }
      
      // إضافة تأمين المركبة
      const insuranceCompanies = ['التعاونية', 'التأمين الوطنية', 'ساب تكافل', 'الراجحي تكافل', 'ملاذ للتأمين'];
      const company = insuranceCompanies[Math.floor(Math.random() * insuranceCompanies.length)];
      const insuranceCost = (Math.floor(Math.random() * 20) + 15) * 100; // 1500-3500
      
      await connection.query(
        `INSERT INTO vehicle_insurance (vehicle_id, policy_number, company, start_date, expiry_date, cost, coverage_type, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          vehicleId,
          'INS-' + Math.floor(Math.random() * 9000000000) + 1000000000,
          company,
          formatDate(new Date(2024, 0, 1)),
          formatDate(new Date(2025, 11, 31)),
          insuranceCost,
          'comprehensive',
          'active'
        ]
      );
      
      // إضافة رخصة القيادة
      await connection.query(
        `INSERT INTO driver_licenses (driver_id, license_number, issue_date, expiry_date, license_type, status) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          driverId,
          '2' + Math.floor(Math.random() * 99999999).toString().padStart(8, '0'),
          formatDate(new Date(2020, 0, 1)),
          formatDate(new Date(2025, 11, 31)),
          'private',
          'active'
        ]
      );
      
      // إضافة رخصة المركبة (استمارة)
      await connection.query(
        `INSERT INTO vehicle_licenses (vehicle_id, license_number, issue_date, expiry_date, status) 
         VALUES (?, ?, ?, ?, ?)`,
        [
          vehicleId,
          '3' + Math.floor(Math.random() * 99999999).toString().padStart(8, '0'),
          formatDate(new Date(2024, 0, 1)),
          formatDate(new Date(2026, 5, 30)),
          'active'
        ]
      );
      
      // طباعة التقدم كل 50 سائق
      if (i % 50 === 0) {
        console.log(`✅ تم إضافة ${i} سائق...`);
      }
    }
    
    await connection.commit();
    
    console.log('\n🎉 تم إضافة 500 سائق بنجاح!');
    console.log('\n📊 ملخص البيانات المضافة:');
    console.log('   ✅ 500 سائق');
    console.log('   ✅ 500 مركبة');
    console.log('   ✅ 1500 مدفوعة');
    console.log('   ✅ ~250 دين مع أقساطهم');
    console.log('   ✅ ~150 عقد تمليك');
    console.log('   ✅ ~1750 مصروف');
    console.log('   ✅ ~1000 سجل صيانة');
    console.log('   ✅ 500 تأمين');
    console.log('   ✅ 500 رخصة قيادة');
    console.log('   ✅ 500 رخصة مركبة');
    console.log('\n🚀 يمكنك الآن تصفح النظام ورؤية جميع البيانات!');
    
  } catch (error) {
    await connection.rollback();
    console.error('❌ خطأ في إضافة البيانات:', error);
    throw error;
  } finally {
    connection.release();
    process.exit(0);
  }
}

generate500Drivers();
