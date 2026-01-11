const mysql = require('mysql2/promise');
require('dotenv').config();

// أسماء عربية للسائقين
const firstNames = ['محمد', 'أحمد', 'علي', 'عبدالله', 'خالد', 'سعد', 'فهد', 'ناصر', 'سلطان', 'عبدالرحمن', 'يوسف', 'إبراهيم', 'عمر', 'حسن', 'حسين', 'طارق', 'ماجد', 'وليد', 'بندر', 'تركي'];
const lastNames = ['العتيبي', 'القحطاني', 'الشمري', 'الدوسري', 'الحربي', 'المطيري', 'الغامدي', 'الزهراني', 'العنزي', 'السبيعي', 'الرشيدي', 'البلوي', 'الجهني', 'العمري', 'الشهري', 'المالكي', 'الأحمدي', 'السلمي', 'الثبيتي', 'الحازمي'];

// ماركات السيارات
const carBrands = [
  { make: 'تويوتا', models: ['كامري', 'كورولا', 'هايلكس', 'لاندكروزر', 'يارس', 'افالون'] },
  { make: 'هيونداي', models: ['سوناتا', 'النترا', 'اكسنت', 'توسان', 'سنتافي'] },
  { make: 'نيسان', models: ['التيما', 'سنترا', 'باترول', 'صني', 'مكسيما'] },
  { make: 'شيفروليه', models: ['ماليبو', 'كابتيفا', 'تاهو', 'سلفرادو'] },
  { make: 'فورد', models: ['تورس', 'اكسبلورر', 'ايدج', 'فيوجن'] },
  { make: 'كيا', models: ['اوبتيما', 'سيراتو', 'سبورتاج', 'سورينتو'] },
];

// شركات التأمين
const insuranceCompanies = ['التعاونية', 'بوبا', 'ملاذ', 'الراجحي', 'ساب تكافل', 'وفا', 'أليانز', 'المتوسط والخليج'];

// أنواع الصيانة
const maintenanceTypes = ['oil_change', 'tire_change', 'brake_service', 'engine_repair', 'ac_service', 'general_checkup'];

const generateFullTestData = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔄 جاري إنشاء البيانات التجريبية الشاملة...\n');

    const driversCount = 100;
    const vehiclesCount = 80;
    
    // 1. إضافة السائقين
    console.log(`📝 إضافة ${driversCount} سائق...`);
    const driverIds = [];
    
    for (let i = 0; i < driversCount; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${firstName} ${lastName}`;
      const phone = `05${Math.floor(Math.random() * 10)}${Math.floor(10000000 + Math.random() * 90000000)}`;
      const status = Math.random() > 0.1 ? 'active' : 'inactive';
      const rating = (3 + Math.random() * 2).toFixed(1);
      const joinDate = new Date(2023, Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28)).toISOString().split('T')[0];
      
      const [result] = await connection.query(
        'INSERT INTO drivers (name, phone, email, status, rating, join_date) VALUES (?, ?, ?, ?, ?, ?)',
        [name, phone, `${phone}@email.com`, status, rating, joinDate]
      );
      driverIds.push(result.insertId);
    }
    console.log(`✅ تم إضافة ${driversCount} سائق`);

    // 2. إضافة المركبات
    console.log(`\n📝 إضافة ${vehiclesCount} مركبة...`);
    const vehicleIds = [];
    
    for (let i = 0; i < vehiclesCount; i++) {
      const brand = carBrands[Math.floor(Math.random() * carBrands.length)];
      const model = brand.models[Math.floor(Math.random() * brand.models.length)];
      const year = 2018 + Math.floor(Math.random() * 6);
      const plateLetters = ['أ', 'ب', 'ح', 'د', 'ر', 'س', 'ص', 'ط', 'ع', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و'];
      const plate = `${plateLetters[Math.floor(Math.random() * plateLetters.length)]}${plateLetters[Math.floor(Math.random() * plateLetters.length)]}${plateLetters[Math.floor(Math.random() * plateLetters.length)]} ${Math.floor(1000 + Math.random() * 9000)}`;
      const status = Math.random() > 0.15 ? 'active' : (Math.random() > 0.5 ? 'maintenance' : 'inactive');
      const mileage = Math.floor(10000 + Math.random() * 150000);
      const assignedDriver = i < driverIds.length ? driverIds[i] : null;
      
      const [result] = await connection.query(
        'INSERT INTO vehicles (plate_number, make, model, year, status, mileage, assigned_driver) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [plate, brand.make, model, year, status, mileage, assignedDriver]
      );
      vehicleIds.push(result.insertId);
    }
    console.log(`✅ تم إضافة ${vehiclesCount} مركبة`);

    // 3. إضافة رخص القيادة
    console.log('\n📝 إضافة رخص القيادة...');
    const licenseTypes = ['private', 'public', 'heavy'];
    
    for (const driverId of driverIds) {
      const issueDate = new Date(2022, Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28));
      const expiryDate = new Date(issueDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + Math.floor(1 + Math.random() * 3));
      
      // بعض الرخص منتهية أو قريبة من الانتهاء
      if (Math.random() < 0.1) {
        expiryDate.setMonth(expiryDate.getMonth() - 6); // منتهية
      } else if (Math.random() < 0.2) {
        expiryDate.setDate(new Date().getDate() + Math.floor(Math.random() * 30)); // قريبة من الانتهاء
      }
      
      const status = expiryDate < new Date() ? 'expired' : (expiryDate < new Date(Date.now() + 30*24*60*60*1000) ? 'active' : 'active');
      
      await connection.query(
        'INSERT INTO driver_licenses (driver_id, license_number, license_type, issue_date, expiry_date, issuing_authority, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [driverId, `DL${100000 + driverId}`, licenseTypes[Math.floor(Math.random() * licenseTypes.length)], issueDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], 'إدارة المرور', status]
      );
    }
    console.log(`✅ تم إضافة ${driverIds.length} رخصة قيادة`);

    // 4. إضافة رخص المركبات
    console.log('\n📝 إضافة رخص المركبات...');
    
    for (const vehicleId of vehicleIds) {
      const issueDate = new Date(2023, Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28));
      const expiryDate = new Date(issueDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      
      if (Math.random() < 0.1) {
        expiryDate.setMonth(expiryDate.getMonth() - 3);
      } else if (Math.random() < 0.15) {
        expiryDate.setDate(new Date().getDate() + Math.floor(Math.random() * 30));
      }
      
      await connection.query(
        'INSERT INTO vehicle_licenses (vehicle_id, license_number, issue_date, expiry_date, issuing_authority, status) VALUES (?, ?, ?, ?, ?, ?)',
        [vehicleId, `VL${200000 + vehicleId}`, issueDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], 'إدارة المرور', expiryDate < new Date() ? 'expired' : 'active']
      );
    }
    console.log(`✅ تم إضافة ${vehicleIds.length} رخصة مركبة`);

    // 5. إضافة التأمينات
    console.log('\n📝 إضافة تأمينات المركبات...');
    
    for (const vehicleId of vehicleIds) {
      const company = insuranceCompanies[Math.floor(Math.random() * insuranceCompanies.length)];
      const type = Math.random() > 0.3 ? 'comprehensive' : 'third_party';
      const startDate = new Date(2024, Math.floor(Math.random() * 6), Math.floor(1 + Math.random() * 28));
      const expiryDate = new Date(startDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      
      if (Math.random() < 0.08) {
        expiryDate.setMonth(expiryDate.getMonth() - 6);
      } else if (Math.random() < 0.15) {
        expiryDate.setDate(new Date().getDate() + Math.floor(Math.random() * 30));
      }
      
      const premium = type === 'comprehensive' ? (2000 + Math.floor(Math.random() * 3000)) : (500 + Math.floor(Math.random() * 1000));
      
      await connection.query(
        'INSERT INTO vehicle_insurance (vehicle_id, insurance_type, policy_number, insurance_company, start_date, expiry_date, premium_amount, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [vehicleId, type, `POL${300000 + vehicleId}`, company, startDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], premium, expiryDate < new Date() ? 'expired' : 'active']
      );
    }
    console.log(`✅ تم إضافة ${vehicleIds.length} تأمين`);

    // 6. إضافة سجلات الصيانة
    console.log('\n📝 إضافة سجلات الصيانة...');
    let maintenanceCount = 0;
    
    for (const vehicleId of vehicleIds) {
      const recordsCount = Math.floor(1 + Math.random() * 4);
      
      for (let j = 0; j < recordsCount; j++) {
        const type = maintenanceTypes[Math.floor(Math.random() * maintenanceTypes.length)];
        const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
        const nextDate = new Date(date);
        nextDate.setMonth(nextDate.getMonth() + 3);
        const cost = 100 + Math.floor(Math.random() * 2000);
        const mileage = 10000 + Math.floor(Math.random() * 100000);
        
        await connection.query(
          `INSERT INTO maintenance (maintenance_number, vehicle_id, maintenance_type, description, cost, maintenance_date, next_maintenance_date, mileage, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [`MNT${400000 + maintenanceCount}`, vehicleId, type, `صيانة ${type}`, cost, date.toISOString().split('T')[0], nextDate.toISOString().split('T')[0], mileage, 'completed', 'medium']
        );
        maintenanceCount++;
      }
    }
    console.log(`✅ تم إضافة ${maintenanceCount} سجل صيانة`);

    // 7. إضافة المدفوعات
    console.log('\n📝 إضافة المدفوعات...');
    let paymentsCount = 0;
    const plans = ['daily', 'weekly', 'monthly'];
    const planAmounts = { daily: 100, weekly: 500, monthly: 2000 };
    
    for (let i = 0; i < Math.min(driverIds.length, 70); i++) {
      const driverId = driverIds[i];
      const [driver] = await connection.query('SELECT name FROM drivers WHERE id = ?', [driverId]);
      const driverName = driver[0]?.name || 'سائق';
      const plan = plans[Math.floor(Math.random() * plans.length)];
      const amount = planAmounts[plan];
      
      // إضافة 3-6 دفعات لكل سائق
      const paymentsPerDriver = 3 + Math.floor(Math.random() * 4);
      
      for (let j = 0; j < paymentsPerDriver; j++) {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() - 30 + (j * 7));
        
        let status = 'pending';
        let paidDate = null;
        
        if (j < paymentsPerDriver - 2) {
          status = 'paid';
          paidDate = new Date(dueDate);
          paidDate.setDate(paidDate.getDate() + Math.floor(Math.random() * 3));
        } else if (dueDate < new Date() && Math.random() > 0.5) {
          status = 'overdue';
        }
        
        await connection.query(
          'INSERT INTO payments (driver_id, driver_name, amount, plan, status, due_date, paid_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [driverId, driverName, amount, plan, status, dueDate.toISOString().split('T')[0], paidDate ? paidDate.toISOString().split('T')[0] : null]
        );
        paymentsCount++;
      }
    }
    console.log(`✅ تم إضافة ${paymentsCount} دفعة`);

    // 8. إضافة الديون
    console.log('\n📝 إضافة الديون...');
    let debtsCount = 0;
    
    for (let i = 0; i < 30; i++) {
      const driverId = driverIds[Math.floor(Math.random() * driverIds.length)];
      const [driver] = await connection.query('SELECT name FROM drivers WHERE id = ?', [driverId]);
      const driverName = driver[0]?.name || 'سائق';
      
      const totalDebt = 1000 + Math.floor(Math.random() * 10000);
      const paidAmount = Math.floor(Math.random() * totalDebt * 0.7);
      const remainingAmount = totalDebt - paidAmount;
      const status = paidAmount === totalDebt ? 'paid' : (paidAmount > 0 ? 'partial' : 'active');
      
      const createdDate = new Date(2024, Math.floor(Math.random() * 6), Math.floor(1 + Math.random() * 28));
      const dueDate = new Date(createdDate);
      dueDate.setMonth(dueDate.getMonth() + 6);
      
      await connection.query(
        'INSERT INTO debts (driver_id, driver_name, total_debt, paid_amount, remaining_amount, status, created_date, due_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [driverId, driverName, totalDebt, paidAmount, remainingAmount, status, createdDate.toISOString().split('T')[0], dueDate.toISOString().split('T')[0], 'دين تجريبي']
      );
      debtsCount++;
    }
    console.log(`✅ تم إضافة ${debtsCount} دين`);

    // 9. إضافة عقود التمليك
    console.log('\n📝 إضافة عقود التمليك...');
    let ownershipCount = 0;
    
    for (let i = 0; i < 20; i++) {
      const driverId = driverIds[50 + i]; // سائقين مختلفين عن الإيجار
      const vehicleId = vehicleIds[60 + i];
      const [driver] = await connection.query('SELECT name FROM drivers WHERE id = ?', [driverId]);
      const [vehicle] = await connection.query('SELECT plate_number, make, model FROM vehicles WHERE id = ?', [vehicleId]);
      
      if (!driver[0] || !vehicle[0]) continue;
      
      const totalPrice = 50000 + Math.floor(Math.random() * 100000);
      const downPayment = Math.floor(totalPrice * 0.2);
      const installmentPeriod = 12 + Math.floor(Math.random() * 24);
      const monthlyInstallment = Math.floor((totalPrice - downPayment) / installmentPeriod);
      const paidMonths = Math.floor(Math.random() * installmentPeriod);
      const paidAmount = paidMonths * monthlyInstallment;
      const remainingAmount = totalPrice - downPayment - paidAmount;
      const completionPercentage = Math.floor(((downPayment + paidAmount) / totalPrice) * 100);
      
      const startDate = new Date(2024, Math.floor(Math.random() * 6), 1);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + installmentPeriod);
      
      const status = completionPercentage >= 100 ? 'completed' : (Math.random() > 0.9 ? 'defaulted' : 'active');
      
      await connection.query(
        `INSERT INTO ownership_vehicles (contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
         total_price, down_payment, paid_amount, remaining_amount, monthly_installment, installment_period, 
         start_date, end_date, status, completion_percentage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [`OWN${500000 + i}`, vehicleId, vehicle[0].plate_number, `${vehicle[0].make} ${vehicle[0].model}`, 
         driverId, driver[0].name, totalPrice, downPayment, paidAmount, remainingAmount, monthlyInstallment, 
         installmentPeriod, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0], status, completionPercentage]
      );
      ownershipCount++;
    }
    console.log(`✅ تم إضافة ${ownershipCount} عقد تمليك`);

    // 10. إضافة المصروفات
    console.log('\n📝 إضافة المصروفات...');
    const expenseCategories = ['fuel', 'maintenance', 'insurance', 'license', 'fine', 'salary', 'rent', 'other'];
    let expensesCount = 0;
    
    for (let i = 0; i < 100; i++) {
      const category = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
      const amount = 100 + Math.floor(Math.random() * 5000);
      const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
      const vehicleId = Math.random() > 0.3 ? vehicleIds[Math.floor(Math.random() * vehicleIds.length)] : null;
      
      await connection.query(
        'INSERT INTO expenses (expense_number, category, amount, expense_date, vehicle_id, description, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [`EXP${600000 + i}`, category, amount, date.toISOString().split('T')[0], vehicleId, `مصروف ${category}`, 'cash']
      );
      expensesCount++;
    }
    console.log(`✅ تم إضافة ${expensesCount} مصروف`);

    // 11. إضافة الرحلات
    console.log('\n📝 إضافة الرحلات...');
    const cities = ['الرياض', 'جدة', 'مكة', 'المدينة', 'الدمام', 'الخبر', 'الطائف', 'تبوك', 'أبها', 'نجران'];
    let tripsCount = 0;
    
    for (let i = 0; i < 150; i++) {
      const driverId = driverIds[Math.floor(Math.random() * driverIds.length)];
      const vehicleId = vehicleIds[Math.floor(Math.random() * vehicleIds.length)];
      const fromCity = cities[Math.floor(Math.random() * cities.length)];
      let toCity = cities[Math.floor(Math.random() * cities.length)];
      while (toCity === fromCity) toCity = cities[Math.floor(Math.random() * cities.length)];
      
      const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
      const distance = 50 + Math.floor(Math.random() * 500);
      const fare = distance * (2 + Math.random());
      const statuses = ['completed', 'completed', 'completed', 'pending', 'in-progress', 'cancelled'];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      
      await connection.query(
        'INSERT INTO trips (driver_id, vehicle_id, from_location, to_location, trip_date, trip_time, distance, fare, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [driverId, vehicleId, fromCity, toCity, date.toISOString().split('T')[0], '08:00:00', distance, Math.floor(fare), status]
      );
      tripsCount++;
    }
    console.log(`✅ تم إضافة ${tripsCount} رحلة`);

    console.log('\n🎉 تم إنشاء جميع البيانات التجريبية بنجاح!');
    console.log('\n📊 ملخص البيانات:');
    console.log(`   - السائقين: ${driversCount}`);
    console.log(`   - المركبات: ${vehiclesCount}`);
    console.log(`   - رخص القيادة: ${driverIds.length}`);
    console.log(`   - رخص المركبات: ${vehicleIds.length}`);
    console.log(`   - التأمينات: ${vehicleIds.length}`);
    console.log(`   - سجلات الصيانة: ${maintenanceCount}`);
    console.log(`   - المدفوعات: ${paymentsCount}`);
    console.log(`   - الديون: ${debtsCount}`);
    console.log(`   - عقود التمليك: ${ownershipCount}`);
    console.log(`   - المصروفات: ${expensesCount}`);
    console.log(`   - الرحلات: ${tripsCount}`);

  } catch (error) {
    console.error('❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

generateFullTestData();
