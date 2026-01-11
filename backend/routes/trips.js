const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');
const router = express.Router();

// جلب جميع الرحلات
router.get('/', auth, async (req, res) => {
  try {
    const [trips] = await pool.query(`
      SELECT t.*, 
             d.name as driver_name, 
             d.phone as driver_phone,
             v.plate_number,
             v.make as vehicle_brand,
             v.model as vehicle_model
      FROM trips t
      LEFT JOIN drivers d ON t.driver_id = d.id
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      ORDER BY t.created_at DESC
    `);
    res.json(trips);
  } catch (error) {
    console.error('Error fetching trips:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// جلب رحلة واحدة
router.get('/:id', auth, async (req, res) => {
  try {
    const [trips] = await pool.query(`
      SELECT t.*, 
             d.name as driver_name, 
             d.phone as driver_phone,
             v.plate_number,
             v.make as vehicle_brand,
             v.model as vehicle_model
      FROM trips t
      LEFT JOIN drivers d ON t.driver_id = d.id
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      WHERE t.id = ?
    `, [req.params.id]);
    
    if (trips.length === 0) {
      return res.status(404).json({ message: 'الرحلة غير موجودة' });
    }
    res.json(trips[0]);
  } catch (error) {
    console.error('Error fetching trip:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// إضافة رحلة جديدة
router.post('/', auth, async (req, res) => {
  try {
    const { 
      driver_id, vehicle_id, from_location, to_location, 
      trip_date, trip_time, distance, fare, status, notes,
      customer_name, customer_phone
    } = req.body;
    
    const [result] = await pool.query(
      `INSERT INTO trips (driver_id, vehicle_id, from_location, to_location, 
        trip_date, trip_time, distance, fare, status, notes, customer_name, customer_phone) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [driver_id, vehicle_id, from_location, to_location, 
       trip_date, trip_time, distance, fare, status || 'pending', notes,
       customer_name, customer_phone]
    );
    
    res.status(201).json({ 
      message: 'تم إضافة الرحلة بنجاح', 
      id: result.insertId 
    });
  } catch (error) {
    console.error('Error creating trip:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تحديث رحلة
router.put('/:id', auth, async (req, res) => {
  try {
    const { 
      driver_id, vehicle_id, from_location, to_location, 
      trip_date, trip_time, distance, fare, status, notes,
      customer_name, customer_phone
    } = req.body;
    
    await pool.query(
      `UPDATE trips SET 
        driver_id = ?, vehicle_id = ?, from_location = ?, to_location = ?,
        trip_date = ?, trip_time = ?, distance = ?, fare = ?, status = ?, 
        notes = ?, customer_name = ?, customer_phone = ?
       WHERE id = ?`,
      [driver_id, vehicle_id, from_location, to_location, 
       trip_date, trip_time, distance, fare, status, notes,
       customer_name, customer_phone, req.params.id]
    );
    
    res.json({ message: 'تم تحديث الرحلة بنجاح' });
  } catch (error) {
    console.error('Error updating trip:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تحديث حالة الرحلة
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE trips SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'تم تحديث حالة الرحلة بنجاح' });
  } catch (error) {
    console.error('Error updating trip status:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// حذف رحلة
router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM trips WHERE id = ?', [req.params.id]);
    res.json({ message: 'تم حذف الرحلة بنجاح' });
  } catch (error) {
    console.error('Error deleting trip:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// إحصائيات الرحلات
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
        SUM(CASE WHEN status = 'completed' THEN fare ELSE 0 END) as total_revenue,
        SUM(distance) as total_distance
      FROM trips
    `);
    res.json(stats[0]);
  } catch (error) {
    console.error('Error fetching trip stats:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// رحلات سائق معين
router.get('/driver/:driverId', auth, async (req, res) => {
  try {
    const [trips] = await pool.query(`
      SELECT t.*, v.plate_number
      FROM trips t
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      WHERE t.driver_id = ?
      ORDER BY t.created_at DESC
    `, [req.params.driverId]);
    res.json(trips);
  } catch (error) {
    console.error('Error fetching driver trips:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
