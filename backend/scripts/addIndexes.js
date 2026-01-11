const { pool } = require('../config/database');

const addIndexes = async () => {
  console.log('🔄 جاري إضافة الـ Indexes لتحسين الأداء...\n');

  const indexes = [
    // Drivers indexes
    { table: 'drivers', name: 'idx_drivers_status', columns: 'status' },
    { table: 'drivers', name: 'idx_drivers_name', columns: 'name' },
    { table: 'drivers', name: 'idx_drivers_phone', columns: 'phone' },
    { table: 'drivers', name: 'idx_drivers_created', columns: 'created_at' },
    
    // Vehicles indexes
    { table: 'vehicles', name: 'idx_vehicles_status', columns: 'status' },
    { table: 'vehicles', name: 'idx_vehicles_plate', columns: 'plate_number' },
    { table: 'vehicles', name: 'idx_vehicles_driver', columns: 'assigned_driver' },
    { table: 'vehicles', name: 'idx_vehicles_created', columns: 'created_at' },
    
    // Payments indexes
    { table: 'payments', name: 'idx_payments_status', columns: 'status' },
    { table: 'payments', name: 'idx_payments_driver', columns: 'driver_id' },
    { table: 'payments', name: 'idx_payments_due_date', columns: 'due_date' },
    { table: 'payments', name: 'idx_payments_plan', columns: 'plan' },
    { table: 'payments', name: 'idx_payments_status_due', columns: 'status, due_date' },
    
    // Debts indexes
    { table: 'debts', name: 'idx_debts_status', columns: 'status' },
    { table: 'debts', name: 'idx_debts_driver', columns: 'driver_id' },
    { table: 'debts', name: 'idx_debts_type', columns: 'debt_type' },
    
    // Expenses indexes
    { table: 'expenses', name: 'idx_expenses_category', columns: 'category' },
    { table: 'expenses', name: 'idx_expenses_date', columns: 'expense_date' },
    { table: 'expenses', name: 'idx_expenses_vehicle', columns: 'vehicle_id' },
    
    // Maintenance indexes
    { table: 'maintenance', name: 'idx_maintenance_vehicle', columns: 'vehicle_id' },
    { table: 'maintenance', name: 'idx_maintenance_type', columns: 'maintenance_type' },
    { table: 'maintenance', name: 'idx_maintenance_next_date', columns: 'next_maintenance_date' },
    { table: 'maintenance', name: 'idx_maintenance_status', columns: 'status' },
    
    // Insurance indexes
    { table: 'vehicle_insurance', name: 'idx_insurance_vehicle', columns: 'vehicle_id' },
    { table: 'vehicle_insurance', name: 'idx_insurance_expiry', columns: 'expiry_date' },
    { table: 'vehicle_insurance', name: 'idx_insurance_status', columns: 'status' },
    
    // Driver licenses indexes
    { table: 'driver_licenses', name: 'idx_dlicense_driver', columns: 'driver_id' },
    { table: 'driver_licenses', name: 'idx_dlicense_expiry', columns: 'expiry_date' },
    { table: 'driver_licenses', name: 'idx_dlicense_status', columns: 'status' },
    
    // Vehicle licenses indexes
    { table: 'vehicle_licenses', name: 'idx_vlicense_vehicle', columns: 'vehicle_id' },
    { table: 'vehicle_licenses', name: 'idx_vlicense_expiry', columns: 'expiry_date' },
    { table: 'vehicle_licenses', name: 'idx_vlicense_status', columns: 'status' },
    
    // Ownership indexes
    { table: 'ownership_vehicles', name: 'idx_ownership_status', columns: 'status' },
    { table: 'ownership_vehicles', name: 'idx_ownership_driver', columns: 'driver_id' },
    { table: 'ownership_vehicles', name: 'idx_ownership_vehicle', columns: 'vehicle_id' },
    
    // Trips indexes
    { table: 'trips', name: 'idx_trips_driver', columns: 'driver_id' },
    { table: 'trips', name: 'idx_trips_status', columns: 'status' },
    { table: 'trips', name: 'idx_trips_date', columns: 'trip_date' },
    
    // Notifications indexes
    { table: 'notifications', name: 'idx_notif_user', columns: 'user_id' },
    { table: 'notifications', name: 'idx_notif_read', columns: 'is_read' },
  ];

  let added = 0;
  let skipped = 0;
  let errors = 0;

  for (const idx of indexes) {
    try {
      // التحقق من وجود الـ index
      const [existing] = await pool.query(`
        SHOW INDEX FROM ${idx.table} WHERE Key_name = ?
      `, [idx.name]);

      if (existing.length > 0) {
        console.log(`⏭️  ${idx.name} موجود مسبقاً`);
        skipped++;
        continue;
      }

      // إضافة الـ index
      await pool.query(`
        CREATE INDEX ${idx.name} ON ${idx.table} (${idx.columns})
      `);
      console.log(`✅ تم إضافة ${idx.name} على ${idx.table}`);
      added++;
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log(`⏭️  ${idx.name} موجود مسبقاً`);
        skipped++;
      } else if (error.code === 'ER_NO_SUCH_TABLE') {
        console.log(`⚠️  جدول ${idx.table} غير موجود`);
        skipped++;
      } else {
        console.error(`❌ خطأ في إضافة ${idx.name}:`, error.message);
        errors++;
      }
    }
  }

  console.log('\n📊 ملخص:');
  console.log(`   ✅ تم إضافة: ${added}`);
  console.log(`   ⏭️  موجود مسبقاً: ${skipped}`);
  console.log(`   ❌ أخطاء: ${errors}`);
  console.log('\n🎉 اكتمل تحسين الـ Indexes!');
  
  process.exit(0);
};

addIndexes().catch(err => {
  console.error('❌ خطأ:', err);
  process.exit(1);
});
