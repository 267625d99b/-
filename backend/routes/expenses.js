const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { success, error, paginated, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const auth = require('../middleware/auth');

// الحصول على جميع المصروفات
router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      e.*,
      v.plate_number as vehicle_plate,
      v.brand as vehicle_make,
      v.model as vehicle_model,
      d.name as driver_name,
      u.username as created_by_name
    FROM expenses e
    LEFT JOIN vehicles v ON e.vehicle_id = v.id
    LEFT JOIN drivers d ON e.driver_id = d.id
    LEFT JOIN users u ON e.created_by = u.id
    ORDER BY e.expense_date DESC, e.created_at DESC
  `);
  
  return success(res, result.rows);
}));

// إحصائيات المصروفات - يجب أن يكون قبل /:id
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  const { start_date, end_date } = req.query;
  
  let dateFilter = '';
  let params = [];
  let paramIndex = 1;
  
  if (start_date && end_date) {
    dateFilter = `WHERE expense_date BETWEEN $${paramIndex++} AND $${paramIndex++}`;
    params = [start_date, end_date];
  }

  // إجمالي المصروفات
  const totalResult = await query(`
    SELECT COALESCE(SUM(amount), 0) as total
    FROM expenses
    ${dateFilter}
  `, params);

  // المصروفات حسب الفئة
  const byCategory = await query(`
    SELECT 
      category,
      COUNT(*) as count,
      SUM(amount) as total
    FROM expenses
    ${dateFilter}
    GROUP BY category
    ORDER BY total DESC
  `, params);

  // المصروفات حسب الشهر (آخر 6 أشهر)
  const byMonth = await query(`
    SELECT 
      TO_CHAR(expense_date, 'YYYY-MM') as month,
      SUM(amount) as total
    FROM expenses
    WHERE expense_date >= CURRENT_DATE - INTERVAL '6 months'
    GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
    ORDER BY month DESC
  `);

  // أكثر المركبات مصروفاً
  let vehicleFilter = dateFilter.replace('WHERE', 'WHERE e.');
  const topVehicles = await query(`
    SELECT 
      v.id,
      v.plate_number,
      v.brand,
      v.model,
      COUNT(e.id) as expense_count,
      SUM(e.amount) as total_expenses
    FROM expenses e
    INNER JOIN vehicles v ON e.vehicle_id = v.id
    ${vehicleFilter}
    GROUP BY v.id, v.plate_number, v.brand, v.model
    ORDER BY total_expenses DESC
    LIMIT 5
  `, params);

  return success(res, {
    total: totalResult.rows[0].total,
    byCategory: byCategory.rows,
    byMonth: byMonth.rows,
    topVehicles: topVehicles.rows
  });
}));

// الحصول على مصروف واحد
router.get('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      e.*,
      v.plate_number as vehicle_plate,
      v.brand as vehicle_make,
      v.model as vehicle_model,
      d.name as driver_name,
      u.username as created_by_name
    FROM expenses e
    LEFT JOIN vehicles v ON e.vehicle_id = v.id
    LEFT JOIN drivers d ON e.driver_id = d.id
    LEFT JOIN users u ON e.created_by = u.id
    WHERE e.id = $1
  `, [req.params.id]);
  
  if (result.rows.length === 0) {
    return notFound(res, 'المصروف غير موجود');
  }
  
  return success(res, result.rows[0]);
}));

// إضافة مصروف جديد
router.post('/', auth, asyncHandler(async (req, res) => {
  const {
    category,
    amount,
    expense_date,
    vehicle_id,
    driver_id,
    description,
    receipt_image,
    payment_method,
    paid_to,
    notes
  } = req.body;

  // توليد رقم مصروف تلقائي
  const expense_number = `EXP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
  const created_by = req.user?.id || null;

  const result = await query(`
    INSERT INTO expenses (
      expense_number, category, amount, expense_date, vehicle_id, driver_id,
      description, receipt_image, payment_method, paid_to, notes, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id
  `, [
    expense_number, category, amount, expense_date, vehicle_id || null, driver_id || null,
    description, receipt_image || null, payment_method, paid_to, notes, created_by
  ]);

  const newExpense = await query(`
    SELECT 
      e.*,
      v.plate_number as vehicle_plate,
      d.name as driver_name
    FROM expenses e
    LEFT JOIN vehicles v ON e.vehicle_id = v.id
    LEFT JOIN drivers d ON e.driver_id = d.id
    WHERE e.id = $1
  `, [result.rows[0].id]);

  return created(res, newExpense.rows[0], 'تم إضافة المصروف بنجاح');
}));

// تحديث مصروف
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const {
    category,
    amount,
    expense_date,
    vehicle_id,
    driver_id,
    description,
    receipt_image,
    payment_method,
    paid_to,
    notes
  } = req.body;

  await query(`
    UPDATE expenses SET
      category = $1,
      amount = $2,
      expense_date = $3,
      vehicle_id = $4,
      driver_id = $5,
      description = $6,
      receipt_image = $7,
      payment_method = $8,
      paid_to = $9,
      notes = $10,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $11
  `, [
    category, amount, expense_date, vehicle_id || null, driver_id || null,
    description, receipt_image, payment_method, paid_to, notes, req.params.id
  ]);

  const updatedExpense = await query(`
    SELECT 
      e.*,
      v.plate_number as vehicle_plate,
      d.name as driver_name
    FROM expenses e
    LEFT JOIN vehicles v ON e.vehicle_id = v.id
    LEFT JOIN drivers d ON e.driver_id = d.id
    WHERE e.id = $1
  `, [req.params.id]);

  return updated(res, updatedExpense.rows[0], 'تم تحديث المصروف بنجاح');
}));

// حذف مصروف
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM expenses WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف المصروف بنجاح');
}));

module.exports = router;
