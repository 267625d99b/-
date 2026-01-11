/**
 * API Routes للحوادث والمخالفات - PostgreSQL Version
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/database-pg');
const { success, error, created, updated, deleted, notFound } = require('../utils/responseHelper');
const { validateId } = require('../middleware/validation');
const { asyncHandler } = require('../middleware/errorHandler');
const auth = require('../middleware/auth');

// ==================== API الحوادث ====================

// جلب جميع الحوادث
router.get('/accidents', auth, asyncHandler(async (req, res) => {
  const { driver_id, vehicle_id, status, severity, from_date, to_date } = req.query;
  
  let queryStr = `
    SELECT a.*, 
           d.name as driver_name, d.phone as driver_phone,
           v.brand as vehicle_make, v.model as vehicle_model, v.plate_number,
           (SELECT COUNT(*) FROM accident_images WHERE accident_id = a.id) as images_count,
           (SELECT COUNT(*) FROM insurance_claims WHERE accident_id = a.id) as claims_count
    FROM accidents a
    LEFT JOIN drivers d ON a.driver_id = d.id
    LEFT JOIN vehicles v ON a.vehicle_id = v.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  if (driver_id) {
    queryStr += ` AND a.driver_id = $${paramIndex++}`;
    params.push(driver_id);
  }
  if (vehicle_id) {
    queryStr += ` AND a.vehicle_id = $${paramIndex++}`;
    params.push(vehicle_id);
  }
  if (status) {
    queryStr += ` AND a.status = $${paramIndex++}`;
    params.push(status);
  }
  if (severity) {
    queryStr += ` AND a.severity = $${paramIndex++}`;
    params.push(severity);
  }
  if (from_date) {
    queryStr += ` AND a.accident_date >= $${paramIndex++}`;
    params.push(from_date);
  }
  if (to_date) {
    queryStr += ` AND a.accident_date <= $${paramIndex++}`;
    params.push(to_date);
  }

  queryStr += ' ORDER BY a.accident_date DESC, a.created_at DESC';

  const result = await query(queryStr, params);
  return success(res, result.rows);
}));

// جلب حادث واحد مع التفاصيل
router.get('/accidents/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const accidentResult = await query(`
    SELECT a.*, 
           d.name as driver_name, d.phone as driver_phone, d.national_id as driver_national_id,
           v.brand as vehicle_make, v.model as vehicle_model, v.plate_number, v.year as vehicle_year
    FROM accidents a
    LEFT JOIN drivers d ON a.driver_id = d.id
    LEFT JOIN vehicles v ON a.vehicle_id = v.id
    WHERE a.id = $1
  `, [req.params.id]);

  if (accidentResult.rows.length === 0) {
    return notFound(res, 'الحادث غير موجود');
  }

  const accident = accidentResult.rows[0];

  // جلب الصور
  const imagesResult = await query(
    'SELECT * FROM accident_images WHERE accident_id = $1 ORDER BY created_at',
    [req.params.id]
  );
  accident.images = imagesResult.rows;

  // جلب المطالبات التأمينية
  const claimsResult = await query(`
    SELECT ic.*, i.company as insurance_company, i.policy_number
    FROM insurance_claims ic
    LEFT JOIN insurance i ON ic.insurance_id = i.id
    WHERE ic.accident_id = $1
    ORDER BY ic.claim_date DESC
  `, [req.params.id]);
  accident.claims = claimsResult.rows;

  return success(res, accident);
}));

// إضافة حادث جديد
router.post('/accidents', auth, asyncHandler(async (req, res) => {
  const {
    driver_id, vehicle_id, accident_date, accident_time, location,
    latitude, longitude, accident_type, severity, description,
    police_report_number, police_report_date, fault_percentage,
    other_party_name, other_party_phone, other_party_vehicle,
    other_party_insurance, injuries, injuries_description,
    estimated_damage, notes, images
  } = req.body;

  const result = await query(`
    INSERT INTO accidents (
      driver_id, vehicle_id, accident_date, accident_time, location,
      latitude, longitude, accident_type, severity, description,
      police_report_number, police_report_date, fault_percentage,
      other_party_name, other_party_phone, other_party_vehicle,
      other_party_insurance, injuries, injuries_description,
      estimated_damage, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
    RETURNING id
  `, [
    driver_id, vehicle_id, accident_date, accident_time, location,
    latitude, longitude, accident_type || 'collision', severity || 'minor', description,
    police_report_number, police_report_date, fault_percentage || 0,
    other_party_name, other_party_phone, other_party_vehicle,
    other_party_insurance, injuries, injuries_description,
    estimated_damage || 0, notes
  ]);

  const accidentId = result.rows[0].id;

  // إضافة الصور إن وجدت
  if (images && images.length > 0) {
    for (const img of images) {
      await query(
        'INSERT INTO accident_images (accident_id, image_url, image_type, description) VALUES ($1, $2, $3, $4)',
        [accidentId, img.url, img.type || 'damage', img.description]
      );
    }
  }

  return created(res, { id: accidentId }, 'تم تسجيل الحادث بنجاح');
}));

// تحديث حادث
router.put('/accidents/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'images');
  if (fields.length === 0) {
    return error(res, 'لا توجد بيانات للتحديث', 400);
  }

  let paramIndex = 1;
  const setClause = fields.map(f => `${f} = $${paramIndex++}`).join(', ');
  const values = fields.map(f => updates[f]);
  values.push(id);

  await query(`UPDATE accidents SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramIndex}`, values);

  return updated(res, null, 'تم تحديث الحادث بنجاح');
}));

// حذف حادث
router.delete('/accidents/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM accidents WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف الحادث بنجاح');
}));

// ==================== API المخالفات ====================

// جلب جميع المخالفات
router.get('/violations', auth, asyncHandler(async (req, res) => {
  const { driver_id, vehicle_id, payment_status, from_date, to_date } = req.query;
  
  let queryStr = `
    SELECT v.*, 
           d.name as driver_name, d.phone as driver_phone,
           vh.brand as vehicle_make, vh.model as vehicle_model, vh.plate_number
    FROM violations v
    LEFT JOIN drivers d ON v.driver_id = d.id
    LEFT JOIN vehicles vh ON v.vehicle_id = vh.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  if (driver_id) {
    queryStr += ` AND v.driver_id = $${paramIndex++}`;
    params.push(driver_id);
  }
  if (vehicle_id) {
    queryStr += ` AND v.vehicle_id = $${paramIndex++}`;
    params.push(vehicle_id);
  }
  if (payment_status) {
    queryStr += ` AND v.payment_status = $${paramIndex++}`;
    params.push(payment_status);
  }
  if (from_date) {
    queryStr += ` AND v.violation_date >= $${paramIndex++}`;
    params.push(from_date);
  }
  if (to_date) {
    queryStr += ` AND v.violation_date <= $${paramIndex++}`;
    params.push(to_date);
  }

  queryStr += ' ORDER BY v.violation_date DESC';

  const result = await query(queryStr, params);
  return success(res, result.rows);
}));

// إضافة مخالفة
router.post('/violations', auth, asyncHandler(async (req, res) => {
  const {
    driver_id, vehicle_id, violation_date, violation_time,
    violation_type, violation_code, location, description,
    fine_amount, points, notes
  } = req.body;

  const result = await query(`
    INSERT INTO violations (
      driver_id, vehicle_id, violation_date, violation_time,
      violation_type, violation_code, location, description,
      fine_amount, points, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING id
  `, [
    driver_id, vehicle_id, violation_date, violation_time,
    violation_type, violation_code, location, description,
    fine_amount || 0, points || 0, notes
  ]);

  return created(res, { id: result.rows[0].id }, 'تم تسجيل المخالفة بنجاح');
}));

// تحديث مخالفة
router.put('/violations/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const fields = Object.keys(updates).filter(k => k !== 'id');
  let paramIndex = 1;
  const setClause = fields.map(f => `${f} = $${paramIndex++}`).join(', ');
  const values = fields.map(f => updates[f]);
  values.push(id);

  await query(`UPDATE violations SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramIndex}`, values);

  return updated(res, null, 'تم تحديث المخالفة بنجاح');
}));

// حذف مخالفة
router.delete('/violations/:id', auth, validateId(), asyncHandler(async (req, res) => {
  await query('DELETE FROM violations WHERE id = $1', [req.params.id]);
  return deleted(res, 'تم حذف المخالفة بنجاح');
}));

// دفع مخالفة
router.post('/violations/:id/pay', auth, validateId(), asyncHandler(async (req, res) => {
  const { payment_reference, payment_date } = req.body;
  
  await query(`
    UPDATE violations 
    SET payment_status = 'paid', 
        payment_date = $1, 
        payment_reference = $2,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $3
  `, [payment_date || new Date().toISOString().split('T')[0], payment_reference, req.params.id]);

  return success(res, null, 'تم تسجيل دفع المخالفة بنجاح');
}));

// ==================== API المطالبات التأمينية ====================

// إضافة مطالبة تأمينية
router.post('/insurance-claims', auth, asyncHandler(async (req, res) => {
  const {
    accident_id, insurance_id, claim_number, claim_date,
    claim_type, claim_amount, deductible, adjuster_name,
    adjuster_phone, notes
  } = req.body;

  const result = await query(`
    INSERT INTO insurance_claims (
      accident_id, insurance_id, claim_number, claim_date,
      claim_type, claim_amount, deductible, adjuster_name,
      adjuster_phone, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id
  `, [
    accident_id, insurance_id, claim_number, claim_date,
    claim_type || 'accident', claim_amount || 0, deductible || 0,
    adjuster_name, adjuster_phone, notes
  ]);

  // تحديث حالة الحادث
  await query(`
    UPDATE accidents 
    SET insurance_claim_number = $1, insurance_claim_status = 'submitted'
    WHERE id = $2
  `, [claim_number, accident_id]);

  return created(res, { id: result.rows[0].id }, 'تم تقديم المطالبة بنجاح');
}));

// تحديث حالة المطالبة
router.put('/insurance-claims/:id', auth, validateId(), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const fields = Object.keys(updates).filter(k => k !== 'id');
  let paramIndex = 1;
  const setClause = fields.map(f => `${f} = $${paramIndex++}`).join(', ');
  const values = fields.map(f => updates[f]);
  values.push(id);

  await query(`UPDATE insurance_claims SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramIndex}`, values);

  return updated(res, null, 'تم تحديث المطالبة بنجاح');
}));


// ==================== الإحصائيات ====================

router.get('/accidents-stats', auth, asyncHandler(async (req, res) => {
  // إجمالي الحوادث
  const totalAccidents = await query('SELECT COUNT(*) as count FROM accidents');
  
  // حسب الحالة
  const byStatus = await query(`
    SELECT status, COUNT(*) as count 
    FROM accidents 
    GROUP BY status
  `);
  
  // حسب الخطورة
  const bySeverity = await query(`
    SELECT severity, COUNT(*) as count 
    FROM accidents 
    GROUP BY severity
  `);
  
  // إجمالي التكاليف
  const totalDamage = await query('SELECT COALESCE(SUM(estimated_damage), 0) as total FROM accidents');
  const totalRepairCost = await query('SELECT COALESCE(SUM(actual_repair_cost), 0) as total FROM accidents');
  
  // المطالبات التأمينية
  const totalClaims = await query('SELECT COUNT(*) as count FROM insurance_claims');
  const totalClaimed = await query('SELECT COALESCE(SUM(claim_amount), 0) as total FROM insurance_claims');
  const totalPaid = await query('SELECT COALESCE(SUM(paid_amount), 0) as total FROM insurance_claims');
  
  // المخالفات
  const totalViolations = await query('SELECT COUNT(*) as count FROM violations');
  const unpaidViolations = await query("SELECT COUNT(*) as count FROM violations WHERE payment_status = 'unpaid'");
  const totalFines = await query('SELECT COALESCE(SUM(fine_amount), 0) as total FROM violations');
  const unpaidFines = await query("SELECT COALESCE(SUM(fine_amount), 0) as total FROM violations WHERE payment_status = 'unpaid'");
  
  // أكثر السائقين حوادث
  const topDriversAccidents = await query(`
    SELECT d.id, d.name, COUNT(a.id) as accidents_count
    FROM drivers d
    LEFT JOIN accidents a ON d.id = a.driver_id
    GROUP BY d.id, d.name
    HAVING COUNT(a.id) > 0
    ORDER BY accidents_count DESC
    LIMIT 5
  `);
  
  // أكثر السائقين مخالفات
  const topDriversViolations = await query(`
    SELECT d.id, d.name, COUNT(v.id) as violations_count, COALESCE(SUM(v.fine_amount), 0) as total_fines
    FROM drivers d
    LEFT JOIN violations v ON d.id = v.driver_id
    GROUP BY d.id, d.name
    HAVING COUNT(v.id) > 0
    ORDER BY violations_count DESC
    LIMIT 5
  `);
  
  // حوادث الشهر الحالي
  const thisMonthAccidents = await query(`
    SELECT COUNT(*) as count 
    FROM accidents 
    WHERE TO_CHAR(accident_date, 'YYYY-MM') = TO_CHAR(CURRENT_DATE, 'YYYY-MM')
  `);
  
  // مخالفات الشهر الحالي
  const thisMonthViolations = await query(`
    SELECT COUNT(*) as count 
    FROM violations 
    WHERE TO_CHAR(violation_date, 'YYYY-MM') = TO_CHAR(CURRENT_DATE, 'YYYY-MM')
  `);

  const stats = {
    total_accidents: totalAccidents.rows[0].count,
    by_status: byStatus.rows,
    by_severity: bySeverity.rows,
    total_damage: totalDamage.rows[0].total,
    total_repair_cost: totalRepairCost.rows[0].total,
    total_claims: totalClaims.rows[0].count,
    total_claimed: totalClaimed.rows[0].total,
    total_paid: totalPaid.rows[0].total,
    total_violations: totalViolations.rows[0].count,
    unpaid_violations: unpaidViolations.rows[0].count,
    total_fines: totalFines.rows[0].total,
    unpaid_fines: unpaidFines.rows[0].total,
    top_drivers_accidents: topDriversAccidents.rows,
    top_drivers_violations: topDriversViolations.rows,
    this_month_accidents: thisMonthAccidents.rows[0].count,
    this_month_violations: thisMonthViolations.rows[0].count,
  };

  return success(res, stats);
}));

// سجل السائق (حوادث + مخالفات)
router.get('/driver-record/:driverId', auth, asyncHandler(async (req, res) => {
  const { driverId } = req.params;

  const driverResult = await query('SELECT * FROM drivers WHERE id = $1', [driverId]);
  
  const accidentsResult = await query(`
    SELECT a.*, v.brand as vehicle_make, v.model as vehicle_model, v.plate_number
    FROM accidents a
    LEFT JOIN vehicles v ON a.vehicle_id = v.id
    WHERE a.driver_id = $1
    ORDER BY a.accident_date DESC
  `, [driverId]);
  
  const violationsResult = await query(`
    SELECT v.*, vh.brand as vehicle_make, vh.model as vehicle_model, vh.plate_number
    FROM violations v
    LEFT JOIN vehicles vh ON v.vehicle_id = vh.id
    WHERE v.driver_id = $1
    ORDER BY v.violation_date DESC
  `, [driverId]);
  
  const totalAccidents = await query('SELECT COUNT(*) as count FROM accidents WHERE driver_id = $1', [driverId]);
  const totalViolations = await query('SELECT COUNT(*) as count FROM violations WHERE driver_id = $1', [driverId]);
  const totalFines = await query('SELECT COALESCE(SUM(fine_amount), 0) as total FROM violations WHERE driver_id = $1', [driverId]);
  const totalPoints = await query('SELECT COALESCE(SUM(points), 0) as total FROM violations WHERE driver_id = $1', [driverId]);

  const record = {
    driver: driverResult.rows[0],
    accidents: accidentsResult.rows,
    violations: violationsResult.rows,
    summary: {
      total_accidents: totalAccidents.rows[0].count,
      total_violations: totalViolations.rows[0].count,
      total_fines: totalFines.rows[0].total,
      total_points: totalPoints.rows[0].total,
    }
  };

  return success(res, record);
}));

module.exports = router;
