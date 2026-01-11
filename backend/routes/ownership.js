const express = require('express');
const { query } = require('../config/database-pg');
const { success, error, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const auth = require('../middleware/auth');
const router = express.Router();

// جلب جميع عقود التمليك
router.get('/', auth, asyncHandler(async (req, res) => {
  const vehiclesResult = await query('SELECT * FROM ownership_vehicles ORDER BY created_at DESC');
  const vehicles = vehiclesResult.rows;
  
  for (let vehicle of vehicles) {
    const installmentsResult = await query(
      'SELECT * FROM ownership_installments WHERE ownership_id = $1 ORDER BY due_date',
      [vehicle.id]
    );
    vehicle.installments = installmentsResult.rows;
  }
  
  return success(res, vehicles);
}));

// إضافة عقد تمليك جديد
router.post('/', auth, asyncHandler(async (req, res) => {
  const { 
    contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
    total_price, down_payment, paid_amount, remaining_amount, monthly_installment, 
    installment_period, start_date, end_date, status, completion_percentage, notes, installments 
  } = req.body;
  
  const result = await query(
    `INSERT INTO ownership_vehicles (contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
      total_price, down_payment, paid_amount, remaining_amount, monthly_installment, installment_period, 
      start_date, end_date, status, completion_percentage, notes) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
     RETURNING id`,
    [contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
     total_price, down_payment, paid_amount || 0, remaining_amount, monthly_installment, 
     installment_period, start_date, end_date, status || 'active', completion_percentage || 0, notes]
  );
  
  const ownershipId = result.rows[0].id;
  
  if (installments && installments.length > 0) {
    for (let inst of installments) {
      await query(
        'INSERT INTO ownership_installments (ownership_id, month, amount, due_date, status, paid_date) VALUES ($1, $2, $3, $4, $5, $6)',
        [ownershipId, inst.month, inst.amount, inst.dueDate, inst.status || 'pending', inst.paidDate || null]
      );
    }
  }
  
  return created(res, { id: ownershipId }, 'تم إضافة عقد التمليك بنجاح');
}));

// تحديث عقد تمليك
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { 
    contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
    total_price, down_payment, paid_amount, remaining_amount, monthly_installment, 
    installment_period, start_date, end_date, status, completion_percentage, notes 
  } = req.body;
  
  await query(
    `UPDATE ownership_vehicles SET 
      contract_number = $1, vehicle_id = $2, vehicle_plate = $3, vehicle_type = $4, 
      driver_id = $5, driver_name = $6, total_price = $7, down_payment = $8, 
      paid_amount = $9, remaining_amount = $10, monthly_installment = $11, 
      installment_period = $12, start_date = $13, end_date = $14, status = $15, 
      completion_percentage = $16, notes = $17, updated_at = CURRENT_TIMESTAMP 
     WHERE id = $18`,
    [contract_number, vehicle_id, vehicle_plate, vehicle_type, driver_id, driver_name, 
     total_price, down_payment, paid_amount, remaining_amount, monthly_installment, 
     installment_period, start_date, end_date, status, completion_percentage, notes, req.params.id]
  );
  
  return updated(res, null, 'تم تحديث عقد التمليك بنجاح');
}));

// دفع قسط
router.post('/:id/pay-installment', auth, validateId(), asyncHandler(async (req, res) => {
  const { installment_id, paid_date } = req.body;
  
  // تحديث حالة القسط
  await query(
    'UPDATE ownership_installments SET status = $1, paid_date = $2 WHERE id = $3',
    ['paid', paid_date, installment_id]
  );
  
  // جلب معلومات القسط
  const installmentsResult = await query(
    'SELECT amount FROM ownership_installments WHERE id = $1',
    [installment_id]
  );
  
  if (installmentsResult.rows.length > 0) {
    const amount = installmentsResult.rows[0].amount;
    
    // تحديث العقد
    await query(
      'UPDATE ownership_vehicles SET paid_amount = paid_amount + $1, remaining_amount = remaining_amount - $1 WHERE id = $2',
      [amount, req.params.id]
    );
    
    // حساب نسبة الإنجاز
    const vehiclesResult = await query(
      'SELECT total_price, paid_amount, down_payment FROM ownership_vehicles WHERE id = $1',
      [req.params.id]
    );
    
    if (vehiclesResult.rows.length > 0) {
      const totalPaid = parseFloat(vehiclesResult.rows[0].paid_amount) + parseFloat(vehiclesResult.rows[0].down_payment);
      const percentage = Math.round((totalPaid / vehiclesResult.rows[0].total_price) * 100);
      
      await query(
        'UPDATE ownership_vehicles SET completion_percentage = $1 WHERE id = $2',
        [percentage, req.params.id]
      );
      
      // التحقق من اكتمال السداد
      if (percentage >= 100) {
        await query(
          'UPDATE ownership_vehicles SET status = $1 WHERE id = $2',
          ['completed', req.params.id]
        );
      }
    }
  }
  
  return success(res, null, 'تم دفع القسط بنجاح');
}));

// حذف عقد تمليك
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM ownership_vehicles WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف عقد التمليك بنجاح');
}));

// تعديل جدول الأقساط
router.put('/:id/installments', auth, validateId(), asyncHandler(async (req, res) => {
  const { installments } = req.body;
  const ownershipId = req.params.id;

  // حذف الأقساط القديمة غير المدفوعة
  await query(
    'DELETE FROM ownership_installments WHERE ownership_id = $1 AND status != $2',
    [ownershipId, 'paid']
  );

  // إضافة/تحديث الأقساط
  for (let inst of installments) {
    if (inst.id && inst.status === 'paid') {
      continue;
    } else if (inst.id) {
      await query(
        'UPDATE ownership_installments SET month = $1, amount = $2, due_date = $3, status = $4 WHERE id = $5',
        [inst.month, inst.amount, inst.due_date, inst.status, inst.id]
      );
    } else {
      await query(
        'INSERT INTO ownership_installments (ownership_id, month, amount, due_date, status) VALUES ($1, $2, $3, $4, $5)',
        [ownershipId, inst.month, inst.amount, inst.due_date, inst.status || 'pending']
      );
    }
  }

  // تحديث إجمالي المبالغ في العقد
  const totalsResult = await query(
    `SELECT SUM(amount) as total, SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as paid 
     FROM ownership_installments WHERE ownership_id = $1`,
    [ownershipId]
  );

  const vehicleResult = await query('SELECT down_payment, total_price FROM ownership_vehicles WHERE id = $1', [ownershipId]);
  
  if (vehicleResult.rows.length > 0) {
    const totalPaid = (parseFloat(totalsResult.rows[0].paid) || 0) + (parseFloat(vehicleResult.rows[0].down_payment) || 0);
    const remaining = vehicleResult.rows[0].total_price - totalPaid;
    const percentage = Math.round((totalPaid / vehicleResult.rows[0].total_price) * 100);

    await query(
      'UPDATE ownership_vehicles SET paid_amount = $1, remaining_amount = $2, completion_percentage = $3 WHERE id = $4',
      [totalsResult.rows[0].paid || 0, remaining, percentage, ownershipId]
    );
  }

  return updated(res, null, 'تم تحديث جدول الأقساط بنجاح');
}));

// إنشاء دين تلقائي عند التعثر
router.post('/:id/create-debt', auth, validateId(), asyncHandler(async (req, res) => {
  const ownershipId = req.params.id;
  
  // جلب معلومات العقد
  const vehiclesResult = await query('SELECT * FROM ownership_vehicles WHERE id = $1', [ownershipId]);
  if (vehiclesResult.rows.length === 0) {
    return notFound(res, 'العقد غير موجود');
  }

  const vehicle = vehiclesResult.rows[0];

  // التحقق من وجود دين مسبق لهذا العقد
  const existingDebtResult = await query(
    'SELECT id FROM debts WHERE source_type = $1 AND source_id = $2',
    ['ownership', ownershipId]
  );

  if (existingDebtResult.rows.length > 0) {
    return error(res, 'يوجد دين مسجل مسبقاً لهذا العقد', 400, { debtId: existingDebtResult.rows[0].id });
  }

  // إنشاء الدين
  const result = await query(
    `INSERT INTO debts (driver_id, driver_name, debt_type, original_amount, remaining_amount, 
     monthly_installment, start_date, status, notes, source_type, source_id) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      vehicle.driver_id,
      vehicle.driver_name,
      'ownership',
      vehicle.remaining_amount,
      vehicle.remaining_amount,
      vehicle.monthly_installment,
      new Date().toISOString().split('T')[0],
      'active',
      `دين تمليك مركبة - ${vehicle.vehicle_plate} - عقد رقم ${vehicle.contract_number}`,
      'ownership',
      ownershipId
    ]
  );

  // تحديث حالة العقد
  await query('UPDATE ownership_vehicles SET status = $1 WHERE id = $2', ['defaulted', ownershipId]);

  return created(res, { debtId: result.rows[0].id }, 'تم إنشاء الدين بنجاح');
}));

module.exports = router;
