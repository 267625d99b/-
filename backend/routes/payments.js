/**
 * Payments Routes - مسارات المدفوعات
 * يوفر جميع endpoints المدفوعات مع PostgreSQL
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, paginated, created, updated, deleted, notFound, serverError } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

// جلب جميع المدفوعات مع معلومات السائق والمركبة
router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      p.*,
      d.name as driver_name,
      d.phone as driver_phone,
      d.email as driver_email,
      d.status as driver_status,
      v.plate_number as vehicle_plate,
      v.brand as vehicle_make,
      v.model as vehicle_model
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    ORDER BY p.payment_date DESC, p.created_at DESC
  `);
  return success(res, result.rows);
}));

// جلب مدفوعة واحدة بالتفاصيل
router.get('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const payment = await query(`
    SELECT 
      p.*,
      d.name as driver_name,
      d.phone as driver_phone,
      d.email as driver_email,
      v.plate_number as vehicle_plate,
      v.brand as vehicle_make,
      v.model as vehicle_model
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.id = $1
  `, [req.params.id]);

  if (payment.rows.length === 0) {
    return notFound(res, 'المدفوعة غير موجودة');
  }

  // جلب سجل الدفعات لهذه المدفوعة
  const history = await query(`
    SELECT * FROM payment_history 
    WHERE payment_id = $1 
    ORDER BY paid_date DESC
  `, [req.params.id]);

  return success(res, { ...payment.rows[0], history: history.rows });
}));

// إحصائيات المدفوعات
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  // إحصائيات عامة
  const totalStats = await query(`
    SELECT 
      COUNT(*) as total_count,
      COALESCE(SUM(amount), 0) as total_amount,
      COALESCE(SUM(CASE WHEN status = 'paid' OR status = 'completed' THEN amount ELSE 0 END), 0) as paid_amount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
      COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue_amount,
      COUNT(CASE WHEN status = 'paid' OR status = 'completed' THEN 1 END) as paid_count,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
      COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_count
    FROM payments
  `);

  // إحصائيات حسب الخطة
  const planStats = await query(`
    SELECT 
      payment_type as plan,
      COUNT(*) as count,
      COALESCE(SUM(amount), 0) as total,
      COUNT(CASE WHEN status = 'paid' OR status = 'completed' THEN 1 END) as paid_count
    FROM payments
    GROUP BY payment_type
  `);

  // إحصائيات الشهر الحالي
  const monthStats = await query(`
    SELECT 
      COUNT(*) as count,
      COALESCE(SUM(amount), 0) as total,
      COALESCE(SUM(CASE WHEN status = 'paid' OR status = 'completed' THEN amount ELSE 0 END), 0) as paid
    FROM payments
    WHERE EXTRACT(MONTH FROM payment_date) = EXTRACT(MONTH FROM CURRENT_DATE) 
      AND EXTRACT(YEAR FROM payment_date) = EXTRACT(YEAR FROM CURRENT_DATE)
  `);

  // المدفوعات المستحقة اليوم
  const todayDue = await query(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments
    WHERE payment_date = CURRENT_DATE AND status = 'pending'
  `);

  // المدفوعات المستحقة هذا الأسبوع
  const weekDue = await query(`
    SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM payments
    WHERE payment_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
      AND status = 'pending'
  `);

  return success(res, {
    total: totalStats.rows[0],
    byPlan: planStats.rows,
    thisMonth: monthStats.rows[0],
    todayDue: todayDue.rows[0],
    weekDue: weekDue.rows[0]
  });
}));

// إحصائيات شهرية للرسم البياني
router.get('/stats/monthly', auth, asyncHandler(async (req, res) => {
  const monthlyStats = await query(`
    SELECT 
      TO_CHAR(payment_date, 'YYYY-MM') as month,
      COUNT(*) as count,
      COALESCE(SUM(amount), 0) as total,
      COALESCE(SUM(CASE WHEN status = 'paid' OR status = 'completed' THEN amount ELSE 0 END), 0) as paid,
      COALESCE(SUM(CASE WHEN status = 'pending' OR status = 'overdue' THEN amount ELSE 0 END), 0) as unpaid
    FROM payments
    WHERE payment_date >= CURRENT_DATE - INTERVAL '12 months'
    GROUP BY TO_CHAR(payment_date, 'YYYY-MM')
    ORDER BY month ASC
  `);
  return success(res, monthlyStats.rows);
}));

// مدفوعات سائق معين
router.get('/driver/:driverId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT p.*, v.plate_number as vehicle_plate
    FROM payments p
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.driver_id = $1
    ORDER BY p.payment_date DESC
  `, [req.params.driverId]);
  return success(res, result.rows);
}));

// مدفوعات مركبة معينة
router.get('/vehicle/:vehicleId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT p.*, d.name as driver_name, d.phone as driver_phone
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    WHERE p.vehicle_id = $1
    ORDER BY p.payment_date DESC
  `, [req.params.vehicleId]);
  return success(res, result.rows);
}));

// إضافة مدفوعة جديدة
router.post('/', auth, asyncHandler(async (req, res) => {
  const { 
    driver_id, amount, payment_type, status, payment_date, paid_date,
    vehicle_id, payment_method, notes, debt_id, ownership_id, source_type
  } = req.body;

  const result = await query(`
    INSERT INTO payments (
      driver_id, amount, payment_type, status, payment_date, 
      vehicle_id, payment_method, notes, debt_id, ownership_id, source_type
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING id
  `, [
    driver_id, amount, payment_type, status || 'pending', 
    payment_date, vehicle_id || null, payment_method || null, notes || null,
    debt_id || null, ownership_id || null, source_type || null
  ]);

  return created(res, { id: result.rows[0].id }, 'تم إضافة المدفوعة بنجاح');
}));

// تحديث مدفوعة
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { 
    driver_id, amount, payment_type, status, payment_date,
    vehicle_id, payment_method, notes 
  } = req.body;

  await query(`
    UPDATE payments SET 
      driver_id = $1, amount = $2, payment_type = $3, 
      status = $4, payment_date = $5,
      vehicle_id = $6, payment_method = $7, notes = $8,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $9
  `, [
    driver_id, amount, payment_type, status, payment_date,
    vehicle_id || null, payment_method || null, notes || null,
    req.params.id
  ]);

  return updated(res, null, 'تم تحديث المدفوعة بنجاح');
}));

// تحديد كمدفوع (Mark as Paid)
router.put('/:id/mark-paid', auth, validateId(), asyncHandler(async (req, res) => {
  const { paid_date, payment_method, amount_paid, notes } = req.body;
  const paymentId = req.params.id;

  // جلب المدفوعة الحالية
  const payment = await query('SELECT * FROM payments WHERE id = $1', [paymentId]);
  if (payment.rows.length === 0) {
    return notFound(res, 'المدفوعة غير موجودة');
  }

  const actualPaidDate = paid_date || new Date().toISOString().split('T')[0];
  const actualAmount = amount_paid || payment.rows[0].amount;

  // تحديث حالة المدفوعة
  await query(`
    UPDATE payments SET 
      status = 'paid', 
      payment_date = $1,
      payment_method = $2,
      notes = CONCAT(COALESCE(notes, ''), E'\n', $3),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
  `, [actualPaidDate, payment_method || 'cash', notes || '', paymentId]);

  // إضافة سجل في تاريخ الدفعات
  await query(`
    INSERT INTO payment_history (
      payment_id, driver_id, amount, paid_date, payment_method, notes, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
  `, [
    paymentId, 
    payment.rows[0].driver_id, 
    actualAmount, 
    actualPaidDate, 
    payment_method || 'cash',
    notes || 'تم الدفع',
    req.user?.id || null
  ]);

  return updated(res, null, 'تم تحديد المدفوعة كمدفوعة بنجاح');
}));

// تحديد عدة مدفوعات كمدفوعة (Bulk Mark as Paid)
router.post('/bulk-mark-paid', auth, asyncHandler(async (req, res) => {
  const { payment_ids, paid_date, payment_method } = req.body;

  if (!payment_ids || payment_ids.length === 0) {
    return error(res, 'الرجاء تحديد مدفوعات', 400, 'NO_PAYMENTS_SELECTED');
  }

  const actualPaidDate = paid_date || new Date().toISOString().split('T')[0];

  // تحديث جميع المدفوعات المحددة
  const placeholders = payment_ids.map((_, i) => `$${i + 3}`).join(', ');
  await query(`
    UPDATE payments SET 
      status = 'paid', 
      payment_date = $1,
      payment_method = $2,
      updated_at = CURRENT_TIMESTAMP
    WHERE id IN (${placeholders}) AND status != 'paid'
  `, [actualPaidDate, payment_method || 'cash', ...payment_ids]);

  // إضافة سجلات في تاريخ الدفعات
  const payments = await query(
    `SELECT id, driver_id, amount FROM payments WHERE id IN (${placeholders})`, 
    payment_ids
  );

  for (const p of payments.rows) {
    await query(`
      INSERT INTO payment_history (
        payment_id, driver_id, amount, paid_date, payment_method, notes, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [p.id, p.driver_id, p.amount, actualPaidDate, payment_method || 'cash', 'دفع جماعي', req.user?.id || null]);
  }

  return success(res, { updated: payment_ids.length }, `تم تحديد ${payment_ids.length} مدفوعات كمدفوعة`);
}));

// إلغاء الدفع (Undo Payment)
router.put('/:id/undo-paid', auth, validateId(), asyncHandler(async (req, res) => {
  await query(`
    UPDATE payments SET 
      status = 'pending', 
      payment_method = NULL,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
  `, [req.params.id]);

  return updated(res, null, 'تم إلغاء الدفع بنجاح');
}));

// حذف مدفوعة
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  // حذف سجل التاريخ أولاً
  await query('DELETE FROM payment_history WHERE payment_id = $1', [req.params.id]);
  // حذف المدفوعة
  await query('DELETE FROM payments WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف المدفوعة بنجاح');
}));

// سجل تاريخ الدفعات
router.get('/history/all', auth, asyncHandler(async (req, res) => {
  const { limit = 100, offset = 0 } = req.query;
  const history = await query(`
    SELECT 
      ph.*,
      p.payment_type,
      d.name as driver_name,
      d.phone as driver_phone
    FROM payment_history ph
    LEFT JOIN payments p ON ph.payment_id = p.id
    LEFT JOIN drivers d ON ph.driver_id = d.id
    ORDER BY ph.paid_date DESC, ph.created_at DESC
    LIMIT $1 OFFSET $2
  `, [parseInt(limit), parseInt(offset)]);
  return success(res, history.rows);
}));

// تحديث حالات المدفوعات المتأخرة
router.post('/update-overdue', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    UPDATE payments 
    SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
    WHERE status = 'pending' 
      AND payment_date < CURRENT_DATE
  `);
  return success(res, { updated: result.rowCount }, 'تم تحديث المدفوعات المتأخرة');
}));

// إنشاء مدفوعات تلقائية للسائقين
router.post('/generate', auth, asyncHandler(async (req, res) => {
  const { driver_ids, payment_type, amount, start_date, count = 1, vehicle_id, notes } = req.body;

  if (!driver_ids || driver_ids.length === 0) {
    return error(res, 'الرجاء تحديد سائقين', 400, 'NO_DRIVERS_SELECTED');
  }

  let createdCount = 0;
  const startDateObj = new Date(start_date || new Date());

  for (const driver_id of driver_ids) {
    for (let i = 0; i < count; i++) {
      let dueDate = new Date(startDateObj);
      
      // حساب تاريخ الاستحقاق حسب الخطة
      if (payment_type === 'daily') {
        dueDate.setDate(dueDate.getDate() + i);
      } else if (payment_type === 'weekly') {
        dueDate.setDate(dueDate.getDate() + (i * 7));
      } else if (payment_type === 'monthly') {
        dueDate.setMonth(dueDate.getMonth() + i);
      } else if (payment_type === 'yearly') {
        dueDate.setFullYear(dueDate.getFullYear() + i);
      }

      await query(`
        INSERT INTO payments (driver_id, amount, payment_type, status, payment_date, vehicle_id, notes)
        VALUES ($1, $2, $3, 'pending', $4, $5, $6)
      `, [driver_id, amount, payment_type, dueDate.toISOString().split('T')[0], vehicle_id || null, notes || null]);
      
      createdCount++;
    }
  }

  return created(res, { created: createdCount }, `تم إنشاء ${createdCount} مدفوعة بنجاح`);
}));

// جلب التذكيرات بالدفعات المستحقة
router.get('/reminders', auth, asyncHandler(async (req, res) => {
  const { days = 7 } = req.query;
  
  // الدفعات المستحقة اليوم
  const todayDue = await query(`
    SELECT p.*, d.phone as driver_phone, d.email as driver_email, v.plate_number as vehicle_plate
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.payment_date = CURRENT_DATE AND p.status = 'pending'
    ORDER BY p.amount DESC
  `);

  // الدفعات المتأخرة
  const overdue = await query(`
    SELECT p.*, d.phone as driver_phone, d.email as driver_email, v.plate_number as vehicle_plate,
           (CURRENT_DATE - p.payment_date) as days_overdue
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.payment_date < CURRENT_DATE AND p.status IN ('pending', 'overdue')
    ORDER BY p.payment_date ASC
  `);

  // الدفعات القادمة
  const upcoming = await query(`
    SELECT p.*, d.phone as driver_phone, d.email as driver_email, v.plate_number as vehicle_plate,
           (p.payment_date - CURRENT_DATE) as days_until_due
    FROM payments p
    LEFT JOIN drivers d ON p.driver_id = d.id
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.payment_date > CURRENT_DATE 
      AND p.payment_date <= CURRENT_DATE + $1 * INTERVAL '1 day'
      AND p.status = 'pending'
    ORDER BY p.payment_date ASC
  `, [parseInt(days)]);

  // ملخص التذكيرات
  const summary = {
    todayCount: todayDue.rows.length,
    todayTotal: todayDue.rows.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    overdueCount: overdue.rows.length,
    overdueTotal: overdue.rows.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    upcomingCount: upcoming.rows.length,
    upcomingTotal: upcoming.rows.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
  };

  return success(res, {
    summary,
    todayDue: todayDue.rows,
    overdue: overdue.rows,
    upcoming: upcoming.rows
  });
}));

// تقرير مفصل للسائق
router.get('/driver-report/:driverId', auth, asyncHandler(async (req, res) => {
  const { driverId } = req.params;
  const { start_date, end_date } = req.query;

  // معلومات السائق
  const driverInfo = await query(`
    SELECT d.*, v.plate_number, v.brand, v.model, v.year
    FROM drivers d
    LEFT JOIN vehicles v ON v.assigned_driver = d.id OR v.driver_id = d.id
    WHERE d.id = $1
  `, [driverId]);

  if (driverInfo.rows.length === 0) {
    return notFound(res, 'السائق غير موجود');
  }

  // بناء شرط التاريخ
  let dateCondition = '';
  const params = [driverId];
  let paramIndex = 2;
  if (start_date && end_date) {
    dateCondition = ` AND p.payment_date BETWEEN $${paramIndex++} AND $${paramIndex++}`;
    params.push(start_date, end_date);
  }

  // إحصائيات المدفوعات
  const paymentStats = await query(`
    SELECT 
      COUNT(*) as total_payments,
      COALESCE(SUM(amount), 0) as total_amount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
      COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0) as overdue_amount,
      COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
      COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_count
    FROM payments p
    WHERE p.driver_id = $1${dateCondition}
  `, params);

  // قائمة المدفوعات
  const payments = await query(`
    SELECT p.*, v.plate_number as vehicle_plate
    FROM payments p
    LEFT JOIN vehicles v ON p.vehicle_id = v.id
    WHERE p.driver_id = $1${dateCondition}
    ORDER BY p.payment_date DESC
  `, params);

  // إحصائيات شهرية
  const monthlyStats = await query(`
    SELECT 
      TO_CHAR(payment_date, 'YYYY-MM') as month,
      COUNT(*) as count,
      COALESCE(SUM(amount), 0) as total,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid
    FROM payments
    WHERE driver_id = $1
    GROUP BY TO_CHAR(payment_date, 'YYYY-MM')
    ORDER BY month DESC
    LIMIT 12
  `, [driverId]);

  return success(res, {
    driver: driverInfo.rows[0],
    paymentStats: paymentStats.rows[0],
    payments: payments.rows,
    monthlyStats: monthlyStats.rows,
    generatedAt: new Date().toISOString()
  });
}));

module.exports = router;
