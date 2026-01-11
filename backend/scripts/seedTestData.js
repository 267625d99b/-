/**
 * سكربت إضافة بيانات تجريبية شاملة
 * يضيف: سائقين، مركبات، مدفوعات، ديون، تمليك، مصروفات، صيانة، تأمين، رخص
 */

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'database.sqlite');
const db = new Database(dbPath);

// أسماء عربية
const firstNames = ['محمد', 'أحمد', 'عبدالله', 'خالد', 'سعد', 'فهد', 'عمر', 'يوسف', 'إبراهيم', 'علي', 'سلطان', 'ناصر', 'عبدالرحمن', 'سعود', 'تركي'];
const lastNames = ['العتيبي', 'الشمري', 'القحطاني', 'الدوسري', 'المطيري', 'الحربي', 'السبيعي', 'الزهراني', 'الغامدي', 'العنزي', 'الرشيدي', 'البلوي', 'الجهني', 'السلمي', 'المالكي'];

// ماركات السيارات
const carBrands = [
  { brand: 'تويوتا', models: ['كامري', 'كورولا', 'هايلكس', 'لاندكروزر', 'يارس'] },
  { brand: 'هيونداي', models: ['سوناتا', 'النترا', 'اكسنت', 'توسان', 'سنتافي'] },
  { brand: 'نيسان', models: ['التيما', 'صني', 'باترول', 'اكستيرا', 'مكسيما'] },
  { brand: 'كيا', models: ['سيراتو', 'اوبتيما', 'سبورتاج', 'سورينتو', 'ريو'] },
  { brand: 'شيفروليه', models: ['ماليبو', 'كابتيفا', 'تاهو', 'سلفرادو', 'كروز'] }
];

const colors = ['أبيض', 'أسود', 'فضي', 'رمادي', 'أزرق', 'أحمر', 'بيج', 'ذهبي'];
const cities = ['الرياض', 'جدة', 'الدمام', 'مكة', 'المدينة', 'الخبر', 'الطائف', 'تبوك'];

// دالة توليد رقم عشوائي
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// دالة توليد تاريخ عشوائي
const randomDate = (start, end) => {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
};

// دالة توليد رقم لوحة
const generatePlate = () => {
  const letters = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';
  const l1 = letters[random(0, letters.length - 1)];
  const l2 = letters[random(0, letters.length - 1)];
  const l3 = letters[random(0, letters.length - 1)];
  const num = random(1000, 9999);
  return `${l1}${l2}${l3} ${num}`;
};

// دالة توليد رقم هاتف
const generatePhone = () => `05${random(0, 9)}${random(1000000, 9999999)}`;

// دالة توليد رقم هوية
const generateNationalId = () => `${random(1, 2)}${random(100000000, 999999999)}`;

console.log('🚀 بدء إضافة البيانات التجريبية...\n');

try {
  // ==================== إضافة السائقين ====================
  console.log('👤 إضافة السائقين...');
  const driverIds = [];
  
  for (let i = 0; i < 20; i++) {
    const firstName = firstNames[random(0, firstNames.length - 1)];
    const lastName = lastNames[random(0, lastNames.length - 1)];
    const name = `${firstName} ${lastName}`;
    
    const result = db.prepare(`
      INSERT INTO drivers (name, phone, email, license_number, license_expiry, national_id, address, status, join_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      generatePhone(),
      `${firstName.toLowerCase()}@example.com`,
      `DL${random(100000, 999999)}`,
      randomDate(new Date('2024-01-01'), new Date('2026-12-31')),
      generateNationalId(),
      cities[random(0, cities.length - 1)],
      random(0, 10) > 2 ? 'active' : 'inactive',
      randomDate(new Date('2022-01-01'), new Date('2024-06-01')),
      ''
    );
    driverIds.push(result.lastInsertRowid);
  }
  console.log(`   ✅ تم إضافة ${driverIds.length} سائق`);


  // ==================== إضافة المركبات ====================
  console.log('🚗 إضافة المركبات...');
  const vehicleIds = [];
  
  for (let i = 0; i < 25; i++) {
    const brandData = carBrands[random(0, carBrands.length - 1)];
    const model = brandData.models[random(0, brandData.models.length - 1)];
    const driverId = random(0, 10) > 3 ? driverIds[random(0, driverIds.length - 1)] : null;
    
    const result = db.prepare(`
      INSERT INTO vehicles (plate_number, brand, model, year, color, type, status, driver_id, daily_rate, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      generatePlate(),
      brandData.brand,
      model,
      random(2018, 2024),
      colors[random(0, colors.length - 1)],
      random(0, 10) > 7 ? 'SUV' : 'سيدان',
      driverId ? 'assigned' : 'available',
      driverId,
      random(100, 300),
      ''
    );
    vehicleIds.push(result.lastInsertRowid);
  }
  console.log(`   ✅ تم إضافة ${vehicleIds.length} مركبة`);

  // ==================== إضافة المدفوعات ====================
  console.log('💰 إضافة المدفوعات...');
  let paymentsCount = 0;
  
  for (let i = 0; i < 50; i++) {
    const driverId = driverIds[random(0, driverIds.length - 1)];
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const status = ['paid', 'pending', 'overdue'][random(0, 2)];
    const paymentDate = status === 'paid' ? randomDate(new Date('2024-01-01'), new Date()) : null;
    
    db.prepare(`
      INSERT INTO payments (driver_id, vehicle_id, amount, payment_date, payment_type, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      vehicleId,
      random(500, 5000),
      paymentDate,
      ['daily', 'weekly', 'monthly'][random(0, 2)],
      status,
      ''
    );
    paymentsCount++;
  }
  console.log(`   ✅ تم إضافة ${paymentsCount} مدفوعة`);

  // ==================== إضافة الديون ====================
  console.log('📋 إضافة الديون...');
  let debtsCount = 0;
  
  for (let i = 0; i < 15; i++) {
    const driverId = driverIds[random(0, driverIds.length - 1)];
    const totalAmount = random(2000, 20000);
    const paidAmount = random(0, totalAmount * 0.7);
    const status = paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';
    
    db.prepare(`
      INSERT INTO debts (driver_id, amount, paid_amount, description, due_date, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      totalAmount,
      paidAmount,
      ['سلفة', 'قرض', 'مخالفات', 'صيانة', 'تأمين'][random(0, 4)],
      randomDate(new Date(), new Date('2025-12-31')),
      status
    );
    debtsCount++;
  }
  console.log(`   ✅ تم إضافة ${debtsCount} دين`);

  // ==================== إضافة عقود التمليك ====================
  console.log('🏠 إضافة عقود التمليك...');
  let ownershipCount = 0;
  
  for (let i = 0; i < 8; i++) {
    const driverId = driverIds[random(0, driverIds.length - 1)];
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const totalAmount = random(50000, 150000);
    const paidAmount = random(10000, totalAmount * 0.6);
    const monthlyInstallment = random(2000, 5000);
    const startDate = randomDate(new Date('2023-01-01'), new Date('2024-06-01'));
    const status = paidAmount >= totalAmount ? 'completed' : 'active';
    
    db.prepare(`
      INSERT INTO ownership_vehicles (driver_id, vehicle_id, total_amount, paid_amount, monthly_installment, start_date, end_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      vehicleId,
      totalAmount,
      paidAmount,
      monthlyInstallment,
      startDate,
      randomDate(new Date('2025-01-01'), new Date('2027-12-31')),
      status,
      ''
    );
    ownershipCount++;
  }
  console.log(`   ✅ تم إضافة ${ownershipCount} عقد تمليك`);


  // ==================== إضافة المصروفات ====================
  console.log('💸 إضافة المصروفات...');
  let expensesCount = 0;
  const expenseCategories = ['وقود', 'صيانة', 'غسيل', 'إطارات', 'زيت', 'تأمين', 'رخصة', 'مخالفات', 'أخرى'];
  
  for (let i = 0; i < 40; i++) {
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const category = expenseCategories[random(0, expenseCategories.length - 1)];
    
    db.prepare(`
      INSERT INTO expenses (vehicle_id, category, amount, expense_date, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      vehicleId,
      category,
      random(50, 2000),
      randomDate(new Date('2024-01-01'), new Date()),
      `${category} للمركبة`
    );
    expensesCount++;
  }
  console.log(`   ✅ تم إضافة ${expensesCount} مصروف`);

  // ==================== إضافة الصيانة ====================
  console.log('🔧 إضافة سجلات الصيانة...');
  let maintenanceCount = 0;
  const maintenanceTypes = ['تغيير زيت', 'فحص دوري', 'إصلاح فرامل', 'تغيير إطارات', 'صيانة محرك', 'تكييف', 'كهرباء'];
  
  for (let i = 0; i < 30; i++) {
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const type = maintenanceTypes[random(0, maintenanceTypes.length - 1)];
    const maintenanceDate = randomDate(new Date('2024-01-01'), new Date());
    
    db.prepare(`
      INSERT INTO maintenance (vehicle_id, type, description, cost, maintenance_date, next_maintenance_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      vehicleId,
      type,
      `${type} - صيانة دورية`,
      random(100, 3000),
      maintenanceDate,
      randomDate(new Date(), new Date('2025-06-30')),
      'completed'
    );
    maintenanceCount++;
  }
  console.log(`   ✅ تم إضافة ${maintenanceCount} سجل صيانة`);

  // ==================== إضافة التأمين ====================
  console.log('🛡️ إضافة بوالص التأمين...');
  let insuranceCount = 0;
  const insuranceCompanies = ['التعاونية', 'بوبا', 'ملاذ', 'الراجحي', 'وفا', 'سلامة', 'الأهلية'];
  
  for (let i = 0; i < vehicleIds.length; i++) {
    const vehicleId = vehicleIds[i];
    const company = insuranceCompanies[random(0, insuranceCompanies.length - 1)];
    const startDate = randomDate(new Date('2024-01-01'), new Date('2024-06-01'));
    
    db.prepare(`
      INSERT INTO insurance (vehicle_id, company, policy_number, start_date, end_date, amount, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      vehicleId,
      company,
      `POL-${random(100000, 999999)}`,
      startDate,
      randomDate(new Date('2024-12-01'), new Date('2025-12-31')),
      random(1000, 4000),
      'active'
    );
    insuranceCount++;
  }
  console.log(`   ✅ تم إضافة ${insuranceCount} بوليصة تأمين`);

  // ==================== إضافة الرخص ====================
  console.log('📄 إضافة الرخص...');
  let licensesCount = 0;
  
  for (let i = 0; i < vehicleIds.length; i++) {
    const vehicleId = vehicleIds[i];
    
    db.prepare(`
      INSERT INTO licenses (vehicle_id, license_type, license_number, issue_date, expiry_date, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      vehicleId,
      'استمارة',
      `LIC-${random(100000, 999999)}`,
      randomDate(new Date('2024-01-01'), new Date('2024-06-01')),
      randomDate(new Date('2024-12-01'), new Date('2025-12-31')),
      'active'
    );
    licensesCount++;
  }
  console.log(`   ✅ تم إضافة ${licensesCount} رخصة`);

  // ==================== إضافة الرحلات ====================
  console.log('🚕 إضافة الرحلات...');
  let tripsCount = 0;
  const locations = ['الرياض', 'جدة', 'الدمام', 'مكة', 'المدينة', 'الخبر', 'الطائف', 'أبها', 'تبوك', 'حائل'];
  
  for (let i = 0; i < 60; i++) {
    const driverId = driverIds[random(0, driverIds.length - 1)];
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const startLoc = locations[random(0, locations.length - 1)];
    let endLoc = locations[random(0, locations.length - 1)];
    while (endLoc === startLoc) endLoc = locations[random(0, locations.length - 1)];
    
    db.prepare(`
      INSERT INTO trips (driver_id, vehicle_id, start_location, end_location, start_time, end_time, distance, fare, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      vehicleId,
      startLoc,
      endLoc,
      randomDate(new Date('2024-01-01'), new Date()),
      randomDate(new Date('2024-01-01'), new Date()),
      random(50, 500),
      random(100, 1500),
      'completed'
    );
    tripsCount++;
  }
  console.log(`   ✅ تم إضافة ${tripsCount} رحلة`);

  // ==================== إضافة العقود ====================
  console.log('📝 إضافة العقود...');
  let contractsCount = 0;
  
  for (let i = 0; i < 12; i++) {
    const driverId = driverIds[random(0, driverIds.length - 1)];
    const vehicleId = vehicleIds[random(0, vehicleIds.length - 1)];
    const contractType = ['rental', 'ownership'][random(0, 1)];
    
    db.prepare(`
      INSERT INTO contracts (driver_id, vehicle_id, contract_type, start_date, end_date, monthly_rent, deposit, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      driverId,
      vehicleId,
      contractType,
      randomDate(new Date('2024-01-01'), new Date('2024-06-01')),
      randomDate(new Date('2025-01-01'), new Date('2026-12-31')),
      random(2000, 5000),
      random(5000, 15000),
      'active',
      ''
    );
    contractsCount++;
  }
  console.log(`   ✅ تم إضافة ${contractsCount} عقد`);

  console.log('\n========================================');
  console.log('✅ تم إضافة جميع البيانات التجريبية بنجاح!');
  console.log('========================================');
  console.log(`📊 ملخص البيانات المضافة:`);
  console.log(`   - السائقين: ${driverIds.length}`);
  console.log(`   - المركبات: ${vehicleIds.length}`);
  console.log(`   - المدفوعات: ${paymentsCount}`);
  console.log(`   - الديون: ${debtsCount}`);
  console.log(`   - عقود التمليك: ${ownershipCount}`);
  console.log(`   - المصروفات: ${expensesCount}`);
  console.log(`   - الصيانة: ${maintenanceCount}`);
  console.log(`   - التأمين: ${insuranceCount}`);
  console.log(`   - الرخص: ${licensesCount}`);
  console.log(`   - الرحلات: ${tripsCount}`);
  console.log(`   - العقود: ${contractsCount}`);
  console.log('========================================\n');

} catch (error) {
  console.error('❌ خطأ:', error.message);
} finally {
  db.close();
}
