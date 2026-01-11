const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { auth } = require('../middleware/auth');
const { success, error, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');

// دالة حساب حالة الصلاحية
function calculateStatus(expiryDate) {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'urgent';
  if (daysUntilExpiry <= 30) return 'warning';
  return 'active';
}

// الحصول على جميع بوالص التأمين
router.get('/', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    ORDER BY i.expiry_date ASC
  `);
  
  // إضافة الحالة المحسوبة
  const insurancesWithStatus = result.rows.map(insurance => ({
    ...insurance,
    computed_status: calculateStatus(insurance.expiry_date)
  }));
  
  return success(res, insurancesWithStatus);
}));

// الحصول على بوليصة واحدة
router.get('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      v.year,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.id = $1
  `, [req.params.id]);
  
  if (result.rows.length === 0) {
    return notFound(res, 'البوليصة غير موجودة');
  }
  
  const insurance = {
    ...result.rows[0],
    computed_status: calculateStatus(result.rows[0].expiry_date)
  };
  
  return success(res, insurance);
}));

// الحصول على تأمينات مركبة محددة
router.get('/vehicle/:vehicleId', auth, asyncHandler(async (req, res) => {
  const result = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.vehicle_id = $1
    ORDER BY i.expiry_date DESC
  `, [req.params.vehicleId]);
  
  const insurancesWithStatus = result.rows.map(insurance => ({
    ...insurance,
    computed_status: calculateStatus(insurance.expiry_date)
  }));
  
  return success(res, insurancesWithStatus);
}));

// إضافة بوليصة جديدة
router.post('/', auth, asyncHandler(async (req, res) => {
  const {
    vehicle_id,
    insurance_type,
    policy_number,
    insurance_company,
    start_date,
    expiry_date,
    premium_amount,
    coverage_details,
    document_url,
    notes
  } = req.body;

  // التحقق من عدم تكرار رقم البوليصة
  const existing = await query(
    'SELECT id FROM vehicle_insurance WHERE policy_number = $1',
    [policy_number]
  );
  
  if (existing.rows.length > 0) {
    return error(res, 'رقم البوليصة موجود مسبقاً', 400);
  }

  // التحقق من صحة التواريخ
  if (new Date(expiry_date) <= new Date(start_date)) {
    return error(res, 'تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء', 400);
  }

  const result = await query(`
    INSERT INTO vehicle_insurance (
      vehicle_id, insurance_type, policy_number, insurance_company,
      start_date, expiry_date, premium_amount, coverage_details,
      document_url, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id
  `, [
    vehicle_id, insurance_type, policy_number, insurance_company,
    start_date, expiry_date, premium_amount, coverage_details || null,
    document_url || null, notes || null
  ]);

  const newInsurance = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.id = $1
  `, [result.rows[0].id]);

  const insurance = {
    ...newInsurance.rows[0],
    computed_status: calculateStatus(newInsurance.rows[0].expiry_date)
  };

  return created(res, insurance, 'تم إضافة البوليصة بنجاح');
}));

// تحديث بوليصة
router.put('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const {
    vehicle_id,
    insurance_type,
    policy_number,
    insurance_company,
    start_date,
    expiry_date,
    premium_amount,
    coverage_details,
    document_url,
    status,
    notes
  } = req.body;

  // التحقق من عدم تكرار رقم البوليصة (باستثناء البوليصة الحالية)
  const existing = await query(
    'SELECT id FROM vehicle_insurance WHERE policy_number = $1 AND id != $2',
    [policy_number, req.params.id]
  );
  
  if (existing.rows.length > 0) {
    return error(res, 'رقم البوليصة موجود مسبقاً', 400);
  }

  // التحقق من صحة التواريخ
  if (new Date(expiry_date) <= new Date(start_date)) {
    return error(res, 'تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء', 400);
  }

  await query(`
    UPDATE vehicle_insurance SET
      vehicle_id = $1,
      insurance_type = $2,
      policy_number = $3,
      insurance_company = $4,
      start_date = $5,
      expiry_date = $6,
      premium_amount = $7,
      coverage_details = $8,
      document_url = $9,
      status = $10,
      notes = $11
    WHERE id = $12
  `, [
    vehicle_id, insurance_type, policy_number, insurance_company,
    start_date, expiry_date, premium_amount, coverage_details,
    document_url, status, notes, req.params.id
  ]);

  const updatedInsurance = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.id = $1
  `, [req.params.id]);

  const insurance = {
    ...updatedInsurance.rows[0],
    computed_status: calculateStatus(updatedInsurance.rows[0].expiry_date)
  };

  return updated(res, insurance, 'تم تحديث البوليصة بنجاح');
}));

// حذف بوليصة
router.delete('/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM vehicle_insurance WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف البوليصة بنجاح');
}));

// تجديد بوليصة
router.post('/:id/renew', auth, validateId(), asyncHandler(async (req, res) => {
  const { new_expiry_date, renewal_cost, new_document_url, notes } = req.body;

  // الحصول على البوليصة الحالية
  const current = await query(
    'SELECT * FROM vehicle_insurance WHERE id = $1',
    [req.params.id]
  );

  if (current.rows.length === 0) {
    return notFound(res, 'البوليصة غير موجودة');
  }

  const oldExpiryDate = current.rows[0].expiry_date;

  // حفظ سجل التجديد
  await query(`
    INSERT INTO renewal_history (
      record_type, record_id, old_expiry_date, new_expiry_date,
      renewal_date, renewal_cost, notes
    ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, $6)
  `, ['insurance', req.params.id, oldExpiryDate, new_expiry_date, renewal_cost || null, notes || null]);

  // تحديث البوليصة
  await query(`
    UPDATE vehicle_insurance SET
      expiry_date = $1,
      document_url = COALESCE($2, document_url),
      status = 'active'
    WHERE id = $3
  `, [new_expiry_date, new_document_url, req.params.id]);

  const renewed = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.id = $1
  `, [req.params.id]);

  const insurance = {
    ...renewed.rows[0],
    computed_status: calculateStatus(renewed.rows[0].expiry_date)
  };

  return updated(res, insurance, 'تم تجديد البوليصة بنجاح');
}));

// الحصول على التأمينات القريبة من الانتهاء
router.get('/alerts/expiring', auth, asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;

  const result = await query(`
    SELECT 
      i.*,
      v.plate_number,
      v.brand as make,
      v.model,
      (i.expiry_date - CURRENT_DATE) as days_until_expiry
    FROM vehicle_insurance i
    INNER JOIN vehicles v ON i.vehicle_id = v.id
    WHERE i.status = 'active'
      AND i.expiry_date <= (CURRENT_DATE + $1 * INTERVAL '1 day')
    ORDER BY i.expiry_date ASC
  `, [days]);

  const insurancesWithStatus = result.rows.map(insurance => ({
    ...insurance,
    computed_status: calculateStatus(insurance.expiry_date)
  }));

  return success(res, insurancesWithStatus);
}));

// إحصائيات التأمين
router.get('/stats/summary', auth, asyncHandler(async (req, res) => {
  // إجمالي التأمينات
  const totalResult = await query(`
    SELECT COUNT(*) as total FROM vehicle_insurance
  `);

  // التأمينات حسب الحالة المحسوبة
  const allInsurances = await query(`
    SELECT 
      expiry_date,
      status
    FROM vehicle_insurance
  `);

  let active = 0, warning = 0, urgent = 0, expired = 0;
  
  allInsurances.rows.forEach(insurance => {
    if (insurance.status === 'cancelled') return;
    
    const computedStatus = calculateStatus(insurance.expiry_date);
    if (computedStatus === 'active') active++;
    else if (computedStatus === 'warning') warning++;
    else if (computedStatus === 'urgent') urgent++;
    else if (computedStatus === 'expired') expired++;
  });

  // التأمينات حسب النوع
  const byType = await query(`
    SELECT 
      insurance_type,
      COUNT(*) as count
    FROM vehicle_insurance
    WHERE status != 'cancelled'
    GROUP BY insurance_type
  `);

  // التأمينات حسب الشركة
  const byCompany = await query(`
    SELECT 
      insurance_company,
      COUNT(*) as count,
      SUM(premium_amount) as total_premium
    FROM vehicle_insurance
    WHERE status != 'cancelled'
    GROUP BY insurance_company
    ORDER BY count DESC
  `);

  // إجمالي تكاليف التأمين
  const costResult = await query(`
    SELECT 
      COALESCE(SUM(premium_amount), 0) as total_cost,
      COALESCE(AVG(premium_amount), 0) as avg_cost
    FROM vehicle_insurance
    WHERE status = 'active'
  `);

  // التأمينات المنتهية خلال الشهر القادم
  const expiringNext30 = await query(`
    SELECT COUNT(*) as count
    FROM vehicle_insurance
    WHERE status = 'active'
      AND expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days')
  `);

  return success(res, {
    total: totalResult.rows[0].total,
    active,
    warning,
    urgent,
    expired,
    byType: byType.rows,
    byCompany: byCompany.rows,
    totalCost: costResult.rows[0].total_cost,
    avgCost: costResult.rows[0].avg_cost,
    expiringNext30: expiringNext30.rows[0].count
  });
}));

module.exports = router;
