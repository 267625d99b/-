const mysql = require('mysql2/promise');
require('dotenv').config();

const firstNames = ['محمد', 'أحمد', 'علي', 'عبدالله', 'خالد', 'سعد', 'فهد', 'ناصر', 'سلطان', 'عبدالرحمن', 'يوسف', 'إبراهيم', 'عمر', 'حسن', 'حسين', 'طارق', 'ماجد', 'وليد', 'بندر', 'تركي', 'سامي', 'راشد', 'صالح', 'عادل', 'منصور'];
const lastNames = ['العتيبي', 'القحطاني', 'الشمري', 'الدوسري', 'الحربي', 'المطيري', 'الغامدي', 'الزهراني', 'العنزي', 'السبيعي', 'الرشيدي', 'البلوي', 'الجهني', 'العمري', 'الشهري', 'المالكي', 'الأحمدي', 'السلمي', 'الثبيتي', 'الحازمي', 'الشريف', 'الهاشمي', 'النعيمي', 'الكعبي'];
const carBrands = [
  { make: 'تويوتا', models: ['كامري', 'كورولا', 'هايلكس', 'لاندكروزر', 'يارس', 'افالون', 'فورتشنر', 'برادو'] },
  { make: 'هيونداي', models: ['سوناتا', 'النترا', 'اكسنت', 'توسان', 'سنتافي', 'كونا', 'ازيرا'] },
  { make: 'نيسان', models: ['التيما', 'سنترا', 'باترول', 'صني', 'مكسيما', 'اكستيرا', 'نافارا'] },
  { make: 'شيفروليه', models: ['ماليبو', 'كابتيفا', 'تاهو', 'سلفرادو', 'ترافيرس', 'امبالا'] },
  { make: 'فورد', models: ['تورس', 'اكسبلورر', 'ايدج', 'فيوجن', 'اكسبيديشن', 'F150'] },
  { make: 'كيا', models: ['اوبتيما', 'سيراتو', 'سبورتاج', 'سورينتو', 'كارنيفال', 'K5'] },
  { make: 'مازدا', models: ['3', '6', 'CX5', 'CX9'] },
  { make: 'هوندا', models: ['اكورد', 'سيفيك', 'CRV', 'بايلوت'] },
];
const insuranceCompanies = ['التعاونية', 'بوبا', 'ملاذ', 'الراجحي', 'ساب تكافل', 'وفا', 'أليانز', 'المتوسط والخليج', 'الأهلية', 'سلامة'];
const maintenanceTypes = ['oil_change', 'tire_change', 'brake_service', 'engine_repair', 'ac_service', 'general_checkup', 'transmission', 'electrical'];
const cities = ['الرياض', 'جدة', 'مكة', 'المدينة', 'الدمام', 'الخبر', 'الطائف', 'تبوك', 'أبها', 'نجران', 'حائل', 'الجبيل', 'ينبع', 'القصيم', 'الأحساء'];
const plateLetters = ['أ', 'ب', 'ح', 'د', 'ر', 'س', 'ص', 'ط', 'ع', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي'];

const generateMassiveData = async () => {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'driver_management',
      port: process.env.DB_PORT || 3306
    });

    console.log('🚀 جاري إنشاء بيانات ضخمة (1000+ من كل شيء)...\n');
    
    const DRIVERS_COUNT = 1000;
    const VEHICLES_COUNT = 800;

    // 1. إضافة السائقين بدفعات
    console.log(`📝 إضافة ${DRIVERS_COUNT} سائق...`);
    const driverIds = [];
    const batchSize = 100;
    
    for (let batch = 0; batch < DRIVERS_COUNT / batchSize; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const name = `${firstName} ${lastName}`;
        const phone = `05${Math.floor(Math.random() * 10)}${Math.floor(10000000 + Math.random() * 90000000)}`;
        const status = Math.random() > 0.1 ? 'active' : 'inactive';
        const rating = (3 + Math.random() * 2).toFixed(1);
        const joinDate = new Date(2022 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28)).toISOString().split('T')[0];
        values.push([name, phone, `driver${batch * batchSize + i}@email.com`, status, rating, joinDate]);
      }
      
      const [result] = await connection.query(
        'INSERT INTO drivers (name, phone, email, status, rating, join_date) VALUES ?',
        [values]
      );
      
      for (let j = 0; j < batchSize; j++) {
        driverIds.push(result.insertId + j);
      }
      process.stdout.write(`\r   تم إضافة ${(batch + 1) * batchSize} سائق...`);
    }
    console.log(`\n✅ تم إضافة ${DRIVERS_COUNT} سائق`);

    // 2. إضافة المركبات
    console.log(`\n📝 إضافة ${VEHICLES_COUNT} مركبة...`);
    const vehicleIds = [];
    
    for (let batch = 0; batch < VEHICLES_COUNT / batchSize; batch++) {
      const values = [];
      for (let i = 0; i < batchSize && (batch * batchSize + i) < VEHICLES_COUNT; i++) {
        const brand = carBrands[Math.floor(Math.random() * carBrands.length)];
        const model = brand.models[Math.floor(Math.random() * brand.models.length)];
        const year = 2018 + Math.floor(Math.random() * 7);
        const plate = `${plateLetters[Math.floor(Math.random() * plateLetters.length)]}${plateLetters[Math.floor(Math.random() * plateLetters.length)]}${plateLetters[Math.floor(Math.random() * plateLetters.length)]} ${Math.floor(1000 + Math.random() * 9000)}`;
        const status = Math.random() > 0.15 ? 'active' : (Math.random() > 0.5 ? 'maintenance' : 'inactive');
        const mileage = Math.floor(10000 + Math.random() * 200000);
        const idx = batch * batchSize + i;
        const assignedDriver = idx < driverIds.length ? driverIds[idx] : null;
        values.push([plate, brand.make, model, year, status, mileage, assignedDriver]);
      }
      
      const [result] = await connection.query(
        'INSERT INTO vehicles (plate_number, make, model, year, status, mileage, assigned_driver) VALUES ?',
        [values]
      );
      
      for (let j = 0; j < values.length; j++) {
        vehicleIds.push(result.insertId + j);
      }
      process.stdout.write(`\r   تم إضافة ${Math.min((batch + 1) * batchSize, VEHICLES_COUNT)} مركبة...`);
    }
    console.log(`\n✅ تم إضافة ${VEHICLES_COUNT} مركبة`);

    // 3. رخص القيادة
    console.log('\n📝 إضافة رخص القيادة...');
    const licenseTypes = ['private', 'public', 'heavy'];
    
    for (let batch = 0; batch < driverIds.length / batchSize; batch++) {
      const values = [];
      for (let i = 0; i < batchSize && (batch * batchSize + i) < driverIds.length; i++) {
        const driverId = driverIds[batch * batchSize + i];
        const issueDate = new Date(2022, Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28));
        const expiryDate = new Date(issueDate);
        expiryDate.setFullYear(expiryDate.getFullYear() + Math.floor(1 + Math.random() * 3));
        if (Math.random() < 0.08) expiryDate.setMonth(expiryDate.getMonth() - 6);
        else if (Math.random() < 0.15) expiryDate.setDate(new Date().getDate() + Math.floor(Math.random() * 30));
        values.push([driverId, `DL${100000 + driverId}`, licenseTypes[Math.floor(Math.random() * licenseTypes.length)], issueDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], 'إدارة المرور', expiryDate < new Date() ? 'expired' : 'active']);
      }
      await connection.query('INSERT INTO driver_licenses (driver_id, license_number, license_type, issue_date, expiry_date, issuing_authority, status) VALUES ?', [values]);
      process.stdout.write(`\r   تم إضافة ${Math.min((batch + 1) * batchSize, driverIds.length)} رخصة...`);
    }
    console.log(`\n✅ تم إضافة ${driverIds.length} رخصة قيادة`);

    // 4. رخص المركبات
    console.log('\n📝 إضافة رخص المركبات...');
    for (let batch = 0; batch < vehicleIds.length / batchSize; batch++) {
      const values = [];
      for (let i = 0; i < batchSize && (batch * batchSize + i) < vehicleIds.length; i++) {
        const vehicleId = vehicleIds[batch * batchSize + i];
        const issueDate = new Date(2023, Math.floor(Math.random() * 12), Math.floor(1 + Math.random() * 28));
        const expiryDate = new Date(issueDate);
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        if (Math.random() < 0.08) expiryDate.setMonth(expiryDate.getMonth() - 3);
        values.push([vehicleId, `VL${200000 + vehicleId}`, issueDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], 'إدارة المرور', expiryDate < new Date() ? 'expired' : 'active']);
      }
      await connection.query('INSERT INTO vehicle_licenses (vehicle_id, license_number, issue_date, expiry_date, issuing_authority, status) VALUES ?', [values]);
      process.stdout.write(`\r   تم إضافة ${Math.min((batch + 1) * batchSize, vehicleIds.length)} رخصة...`);
    }
    console.log(`\n✅ تم إضافة ${vehicleIds.length} رخصة مركبة`);

    // 5. التأمينات
    console.log('\n📝 إضافة التأمينات...');
    for (let batch = 0; batch < vehicleIds.length / batchSize; batch++) {
      const values = [];
      for (let i = 0; i < batchSize && (batch * batchSize + i) < vehicleIds.length; i++) {
        const vehicleId = vehicleIds[batch * batchSize + i];
        const company = insuranceCompanies[Math.floor(Math.random() * insuranceCompanies.length)];
        const type = Math.random() > 0.3 ? 'comprehensive' : 'third_party';
        const startDate = new Date(2024, Math.floor(Math.random() * 6), Math.floor(1 + Math.random() * 28));
        const expiryDate = new Date(startDate);
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        if (Math.random() < 0.08) expiryDate.setMonth(expiryDate.getMonth() - 6);
        const premium = type === 'comprehensive' ? (2000 + Math.floor(Math.random() * 3000)) : (500 + Math.floor(Math.random() * 1000));
        values.push([vehicleId, type, `POL${300000 + vehicleId}`, company, startDate.toISOString().split('T')[0], expiryDate.toISOString().split('T')[0], premium, expiryDate < new Date() ? 'expired' : 'active']);
      }
      await connection.query('INSERT INTO vehicle_insurance (vehicle_id, insurance_type, policy_number, insurance_company, start_date, expiry_date, premium_amount, status) VALUES ?', [values]);
      process.stdout.write(`\r   تم إضافة ${Math.min((batch + 1) * batchSize, vehicleIds.length)} تأمين...`);
    }
    console.log(`\n✅ تم إضافة ${vehicleIds.length} تأمين`);

    // 6. الصيانة (2000+ سجل)
    console.log('\n📝 إضافة سجلات الصيانة...');
    let maintenanceCount = 0;
    const startMntId = Date.now();
    for (let batch = 0; batch < 25; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const vehicleId = vehicleIds[Math.floor(Math.random() * vehicleIds.length)];
        const type = maintenanceTypes[Math.floor(Math.random() * maintenanceTypes.length)];
        const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
        const nextDate = new Date(date);
        nextDate.setMonth(nextDate.getMonth() + 3);
        const cost = 100 + Math.floor(Math.random() * 3000);
        const mileage = 10000 + Math.floor(Math.random() * 150000);
        values.push([`MNT${startMntId + maintenanceCount + i}`, vehicleId, type, `صيانة ${type}`, cost, date.toISOString().split('T')[0], nextDate.toISOString().split('T')[0], mileage, 'completed', 'medium']);
      }
      await connection.query('INSERT INTO maintenance (maintenance_number, vehicle_id, maintenance_type, description, cost, maintenance_date, next_maintenance_date, mileage, status, priority) VALUES ?', [values]);
      maintenanceCount += batchSize;
      process.stdout.write(`\r   تم إضافة ${maintenanceCount} سجل صيانة...`);
    }
    console.log(`\n✅ تم إضافة ${maintenanceCount} سجل صيانة`);

    // 7. المدفوعات (3000+ دفعة)
    console.log('\n📝 إضافة المدفوعات...');
    const plans = ['daily', 'weekly', 'monthly'];
    const planAmounts = { daily: 100, weekly: 500, monthly: 2000 };
    let paymentsCount = 0;
    
    // جلب أسماء السائقين
    const [driversData] = await connection.query('SELECT id, name FROM drivers');
    const driversMap = {};
    driversData.forEach(d => driversMap[d.id] = d.name);
    
    for (let batch = 0; batch < 30; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const driverId = driverIds[Math.floor(Math.random() * driverIds.length)];
        const driverName = driversMap[driverId] || 'سائق';
        const plan = plans[Math.floor(Math.random() * plans.length)];
        const amount = planAmounts[plan];
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() - 60 + Math.floor(Math.random() * 90));
        let status = 'pending';
        let paidDate = null;
        if (Math.random() < 0.6) {
          status = 'paid';
          paidDate = new Date(dueDate);
          paidDate.setDate(paidDate.getDate() + Math.floor(Math.random() * 5));
        } else if (dueDate < new Date() && Math.random() > 0.5) {
          status = 'overdue';
        }
        values.push([driverId, driverName, amount, plan, status, dueDate.toISOString().split('T')[0], paidDate ? paidDate.toISOString().split('T')[0] : null]);
      }
      await connection.query('INSERT INTO payments (driver_id, driver_name, amount, plan, status, due_date, paid_date) VALUES ?', [values]);
      paymentsCount += batchSize;
      process.stdout.write(`\r   تم إضافة ${paymentsCount} دفعة...`);
    }
    console.log(`\n✅ تم إضافة ${paymentsCount} دفعة`);

    // 8. الديون (500+ دين)
    console.log('\n📝 إضافة الديون...');
    let debtsCount = 0;
    for (let batch = 0; batch < 5; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const driverId = driverIds[Math.floor(Math.random() * driverIds.length)];
        const driverName = driversMap[driverId] || 'سائق';
        const totalDebt = 1000 + Math.floor(Math.random() * 15000);
        const paidAmount = Math.floor(Math.random() * totalDebt * 0.7);
        const remainingAmount = totalDebt - paidAmount;
        const status = paidAmount === totalDebt ? 'paid' : (paidAmount > 0 ? 'partial' : 'active');
        const createdDate = new Date(2024, Math.floor(Math.random() * 6), Math.floor(1 + Math.random() * 28));
        const dueDate = new Date(createdDate);
        dueDate.setMonth(dueDate.getMonth() + 6);
        values.push([driverId, driverName, totalDebt, paidAmount, remainingAmount, status, createdDate.toISOString().split('T')[0], dueDate.toISOString().split('T')[0], 'دين تجريبي']);
      }
      await connection.query('INSERT INTO debts (driver_id, driver_name, total_debt, paid_amount, remaining_amount, status, created_date, due_date, notes) VALUES ?', [values]);
      debtsCount += batchSize;
      process.stdout.write(`\r   تم إضافة ${debtsCount} دين...`);
    }
    console.log(`\n✅ تم إضافة ${debtsCount} دين`);

    // 9. عقود التمليك (200+ عقد)
    console.log('\n📝 إضافة عقود التمليك...');
    const [vehiclesData] = await connection.query('SELECT id, plate_number, make, model FROM vehicles LIMIT 250');
    let ownershipCount = 0;
    
    for (let i = 0; i < 200; i++) {
      const driverId = driverIds[500 + i];
      const vehicle = vehiclesData[i % vehiclesData.length];
      const driverName = driversMap[driverId] || 'سائق';
      const totalPrice = 50000 + Math.floor(Math.random() * 150000);
      const downPayment = Math.floor(totalPrice * 0.2);
      const installmentPeriod = 12 + Math.floor(Math.random() * 36);
      const monthlyInstallment = Math.floor((totalPrice - downPayment) / installmentPeriod);
      const paidMonths = Math.floor(Math.random() * installmentPeriod);
      const paidAmount = paidMonths * monthlyInstallment;
      const remainingAmount = totalPrice - downPayment - paidAmount;
      const completionPercentage = Math.floor(((downPayment + paidAmount) / totalPrice) * 100);
      const startDate = new Date(2023 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 12), 1);
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + installmentPeriod);
      const status = completionPercentage >= 100 ? 'completed' : (Math.random() > 0.92 ? 'defaulted' : 'active');
      
      await connection.query(
        `INSERT INTO ownership_vehicles (contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, total_price, down_payment, paid_amount, remaining_amount, monthly_installment, installment_period, start_date, end_date, status, completion_percentage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [`OWN${Date.now() + i}`, vehicle.id, vehicle.plate_number, `${vehicle.make} ${vehicle.model}`, driverId, driverName, totalPrice, downPayment, paidAmount, remainingAmount, monthlyInstallment, installmentPeriod, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0], status, completionPercentage]
      );
      ownershipCount++;
      if (i % 50 === 0) process.stdout.write(`\r   تم إضافة ${ownershipCount} عقد...`);
    }
    console.log(`\n✅ تم إضافة ${ownershipCount} عقد تمليك`);

    // 10. المصروفات (1500+ مصروف)
    console.log('\n📝 إضافة المصروفات...');
    const expenseCategories = ['fuel', 'maintenance', 'insurance', 'license', 'fine', 'salary', 'rent', 'other'];
    let expensesCount = 0;
    
    for (let batch = 0; batch < 15; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const category = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
        const amount = 50 + Math.floor(Math.random() * 5000);
        const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
        const vehicleId = Math.random() > 0.3 ? vehicleIds[Math.floor(Math.random() * vehicleIds.length)] : null;
        values.push([`EXP${Date.now() + expensesCount + i}`, category, amount, date.toISOString().split('T')[0], vehicleId, `مصروف ${category}`, 'cash']);
      }
      await connection.query('INSERT INTO expenses (expense_number, category, amount, expense_date, vehicle_id, description, payment_method) VALUES ?', [values]);
      expensesCount += batchSize;
      process.stdout.write(`\r   تم إضافة ${expensesCount} مصروف...`);
    }
    console.log(`\n✅ تم إضافة ${expensesCount} مصروف`);

    // 11. الرحلات (2000+ رحلة)
    console.log('\n📝 إضافة الرحلات...');
    let tripsCount = 0;
    const tripStatuses = ['completed', 'completed', 'completed', 'completed', 'pending', 'in-progress', 'cancelled'];
    
    for (let batch = 0; batch < 20; batch++) {
      const values = [];
      for (let i = 0; i < batchSize; i++) {
        const driverId = driverIds[Math.floor(Math.random() * driverIds.length)];
        const vehicleId = vehicleIds[Math.floor(Math.random() * vehicleIds.length)];
        const fromCity = cities[Math.floor(Math.random() * cities.length)];
        let toCity = cities[Math.floor(Math.random() * cities.length)];
        while (toCity === fromCity) toCity = cities[Math.floor(Math.random() * cities.length)];
        const date = new Date(2024, Math.floor(Math.random() * 11), Math.floor(1 + Math.random() * 28));
        const distance = 20 + Math.floor(Math.random() * 800);
        const fare = Math.floor(distance * (1.5 + Math.random()));
        const status = tripStatuses[Math.floor(Math.random() * tripStatuses.length)];
        const time = `${String(6 + Math.floor(Math.random() * 14)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`;
        values.push([driverId, vehicleId, fromCity, toCity, date.toISOString().split('T')[0], time, distance, fare, status]);
      }
      await connection.query('INSERT INTO trips (driver_id, vehicle_id, from_location, to_location, trip_date, trip_time, distance, fare, status) VALUES ?', [values]);
      tripsCount += batchSize;
      process.stdout.write(`\r   تم إضافة ${tripsCount} رحلة...`);
    }
    console.log(`\n✅ تم إضافة ${tripsCount} رحلة`);

    console.log('\n' + '='.repeat(50));
    console.log('🎉 تم إنشاء جميع البيانات الضخمة بنجاح!');
    console.log('='.repeat(50));
    console.log('\n📊 ملخص البيانات:');
    console.log(`   ✓ السائقين: ${DRIVERS_COUNT}`);
    console.log(`   ✓ المركبات: ${VEHICLES_COUNT}`);
    console.log(`   ✓ رخص القيادة: ${driverIds.length}`);
    console.log(`   ✓ رخص المركبات: ${vehicleIds.length}`);
    console.log(`   ✓ التأمينات: ${vehicleIds.length}`);
    console.log(`   ✓ سجلات الصيانة: ${maintenanceCount}`);
    console.log(`   ✓ المدفوعات: ${paymentsCount}`);
    console.log(`   ✓ الديون: ${debtsCount}`);
    console.log(`   ✓ عقود التمليك: ${ownershipCount}`);
    console.log(`   ✓ المصروفات: ${expensesCount}`);
    console.log(`   ✓ الرحلات: ${tripsCount}`);
    console.log('\n📈 إجمالي السجلات: ' + (DRIVERS_COUNT + VEHICLES_COUNT + driverIds.length + vehicleIds.length * 2 + maintenanceCount + paymentsCount + debtsCount + ownershipCount + expensesCount + tripsCount));

  } catch (error) {
    console.error('\n❌ خطأ:', error.message);
  } finally {
    if (connection) await connection.end();
  }
};

generateMassiveData();
