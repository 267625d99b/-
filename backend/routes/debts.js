const express = require('express');
const { query } = require('../config/database-pg');
const { success, error, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const auth = require('../middleware/auth');
const router = express.Router();

// أنواع الديون
const DEBT_TYPES = {
  advance: 'سلفة',
  loan: 'قرض',
  violation: 'مخالفات',
  maintenance: 'صيانة',
  insurance: 'تأمين',
  fuel: 'وقود',
  other: 'أخرى'
};

// طرق الدفع
const PAYMENT_METHODS = {
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  check: 'شيك',
  card: 'بطاقة',
  other: 'أخرى'
};

// جلب جميع الديون
router.get('/', auth, asyncHandler(async (req, res) => {
  const debtsResult = await query('SELECT * FROM debts ORDER BY created_at DESC');
  const debts = debtsResult.rows;
  
  for (let debt of debts) {
    const installmentsResult = await query(
      'SELECT * FROM debt_installments WHERE debt_id = $1 ORDER BY due_date',
      [debt.id]
    );
    debt.installments = installmentsResult.rows;
    debt.debt_type_name = DEBT_TYPES[debt.debt_type] || 'أخرى';
  }
  
  return success(res, debts);
}));

// جلب أنواع الديون
router.get('/types', auth, asyncHandler(async (req, res) => {
  return success(res, DEBT_TYPES);
}));

// جلب طرق الدفع
router.get('/payment-methods', auth, asyncHandler(async (req, res) => {
  return success(res, PAYMENT_METHODS);
}));

// جلب تنبيهات الأقساط
router.get('/alerts', auth, asyncHandler(async (req, res) => {
  // الأقساط المستحقة خلال 7 أيام
  const upcomingResult = await query(`
    SELECT 
      di.id, di.debt_id, di.amount, di.due_date, di.status,
      d.driver_name, d.vehicle_plate
    FROM debt_installments di
    INNER JOIN debts d ON di.debt_id = d.id
    WHERE di.status = 'pending'
      AND di.due_date <= CURRENT_DATE + INTERVAL '7 days'
      AND di.due_date >= CURRENT_DATE
    ORDER BY di.due_date ASC
  `);

  // الأقساط المتأخرة
  const overdueResult = await query(`
    SELECT 
      di.id, di.debt_id, di.amount, di.due_date, di.status,
      d.driver_name, d.vehicle_plate,
      CURRENT_DATE - di.due_date as days_overdue
    FROM debt_installments di
    INNER JOIN debts d ON di.debt_id = d.id
    WHERE di.status IN ('pending', 'overdue')
      AND di.due_date < CURRENT_DATE
    ORDER BY di.due_date ASC
  `);

  const upcomingInstallments = upcomingResult.rows;
  const overdueInstallments = overdueResult.rows;

  // إحصائيات
  const overdueCount = overdueInstallments.length;
  const overdueAmount = overdueInstallments.reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);
  const upcomingCount = upcomingInstallments.length;
  const upcomingAmount = upcomingInstallments.reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);

  return success(res, {
    upcoming: upcomingInstallments.map(i => ({ ...i, debt_type: 'other', debt_type_name: 'أخرى' })),
    overdue: overdueInstallments.map(i => ({ ...i, debt_type: 'other', debt_type_name: 'أخرى' })),
    stats: { overdue_count: overdueCount, overdue_amount: overdueAmount, upcoming_count: upcomingCount, upcoming_amount: upcomingAmount }
  });
}));

// جلب سجل مدفوعات دين معين
router.get('/:id/payment-history', auth, validateId(), asyncHandler(async (req, res) => {
  try {
    const historyResult = await query(
      'SELECT * FROM debt_payment_history WHERE debt_id = $1 ORDER BY payment_date DESC',
      [req.params.id]
    );
    return success(res, historyResult.rows.map(h => ({ ...h, payment_method_name: PAYMENT_METHODS[h.payment_method] || 'أخرى' })));
  } catch (err) {
    // إذا الجدول غير موجود
    return success(res, []);
  }
}));

// إضافة دين جديد
router.post('/', auth, asyncHandler(async (req, res) => {
  const { 
    driver_id, driver_name, debt_type, vehicle_id, vehicle_plate,
    total_debt, down_payment, paid_amount, remaining_amount, 
    status, due_date, created_date, notes, installments 
  } = req.body;
  
  const result = await query(
    `INSERT INTO debts (driver_id, driver_name, debt_type, vehicle_id, vehicle_plate,
      total_debt, down_payment, paid_amount, remaining_amount, status, due_date, created_date, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id`,
    [driver_id, driver_name, debt_type || 'other', vehicle_id || null, vehicle_plate || null,
     total_debt, down_payment || 0, paid_amount || 0, remaining_amount, status || 'active', due_date, created_date, notes]
  );
  
  const debtId = result.rows[0].id;
  
  if (installments && installments.length > 0) {
    for (let inst of installments) {
      await query(
        'INSERT INTO debt_installments (debt_id, month, amount, due_date, status, paid_date) VALUES ($1, $2, $3, $4, $5, $6)',
        [debtId, inst.month, inst.amount, inst.dueDate, inst.status || 'pending', inst.paidDate || null]
      );
    }
  }
  
  return created(res, { id: debtId }, 'تم إضافة الدين بنجاح');
}));

// تحديث دين
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { 
    driver_id, driver_name, debt_type, vehicle_id, vehicle_plate,
    total_debt, down_payment, paid_amount, remaining_amount, 
    status, due_date, created_date, notes 
  } = req.body;
  
  await query(
    `UPDATE debts SET driver_id = $1, driver_name = $2, debt_type = $3, vehicle_id = $4, vehicle_plate = $5,
      total_debt = $6, down_payment = $7, paid_amount = $8, remaining_amount = $9, status = $10, 
      due_date = $11, created_date = $12, notes = $13, updated_at = CURRENT_TIMESTAMP
     WHERE id = $14`,
    [driver_id, driver_name, debt_type || 'other', vehicle_id || null, vehicle_plate || null,
     total_debt, down_payment || 0, paid_amount, remaining_amount, status, due_date, created_date, notes, req.params.id]
  );
  
  return updated(res, null, 'تم تحديث الدين بنجاح');
}));

// دفع قسط
router.post('/:id/pay-installment', auth, validateId(), asyncHandler(async (req, res) => {
  const { installment_id, paid_date, payment_method, reference_number, notes, is_partial, partial_amount } = req.body;
  const debtId = req.params.id;
  
  // جلب معلومات القسط
  const installmentsResult = await query('SELECT amount FROM debt_installments WHERE id = $1', [installment_id]);
  
  if (installmentsResult.rows.length === 0) {
    return notFound(res, 'القسط غير موجود');
  }

  const installmentAmount = parseFloat(installmentsResult.rows[0].amount);
  let paymentAmount = installmentAmount;

  if (is_partial && partial_amount) {
    paymentAmount = Math.min(parseFloat(partial_amount), installmentAmount);
    if (paymentAmount < installmentAmount) {
      // تحديث مبلغ القسط المتبقي
      await query('UPDATE debt_installments SET amount = $1 WHERE id = $2', [installmentAmount - paymentAmount, installment_id]);
    } else {
      // دفع كامل
      await query('UPDATE debt_installments SET status = $1, paid_date = $2 WHERE id = $3', ['paid', paid_date, installment_id]);
    }
  } else {
    // دفع كامل
    await query('UPDATE debt_installments SET status = $1, paid_date = $2 WHERE id = $3', ['paid', paid_date, installment_id]);
  }
  
  // تحديث الدين
  await query('UPDATE debts SET paid_amount = paid_amount + $1, remaining_amount = remaining_amount - $1 WHERE id = $2', [paymentAmount, debtId]);
  
  // التحقق من اكتمال السداد
  const debtsResult = await query('SELECT remaining_amount, total_debt FROM debts WHERE id = $1', [debtId]);
  
  if (debtsResult.rows.length > 0) {
    if (debtsResult.rows[0].remaining_amount <= 0) {
      await query('UPDATE debts SET status = $1 WHERE id = $2', ['paid', debtId]);
    } else if (debtsResult.rows[0].remaining_amount < debtsResult.rows[0].total_debt) {
      await query('UPDATE debts SET status = $1 WHERE id = $2', ['partial', debtId]);
    }
  }

  // محاولة إضافة سجل في تاريخ المدفوعات
  try {
    await query(
      `INSERT INTO debt_payment_history (debt_id, installment_id, amount, payment_date, payment_method, reference_number, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [debtId, installment_id, paymentAmount, paid_date, payment_method || 'cash', reference_number || null, notes || null]
    );
  } catch (e) {
    // تجاهل الخطأ إذا الجدول غير موجود
  }
  
  return success(res, { paid_amount: paymentAmount }, 'تم دفع القسط بنجاح');
}));

// حذف دين
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM debts WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الدين بنجاح');
}));

module.exports = router;
