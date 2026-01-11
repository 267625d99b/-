const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

// جلب جميع المركبات مع دعم pagination
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';
    const status = req.query.status || '';
    
    let query = `
      SELECT v.*, d.name as assigned_driver_name 
      FROM vehicles v 
      LEFT JOIN drivers d ON v.assigned_driver = d.id
    `;
    let countQuery = 'SELECT COUNT(*) as total FROM vehicles v';
    const params = [];
    const conditions = [];
    
    if (search) {
      conditions.push('(v.plate_number LIKE ? OR v.make LIKE ? OR v.model LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (status) {
      conditions.push('v.status = ?');
      params.push(status);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
      countQuery += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY v.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const [vehicles] = await pool.query(query, params);
    const [countResult] = await pool.query(countQuery, params.slice(0, -2));
    
    // إرجاع البيانات بتنسيق متوافق مع الفرونت اند
    if (req.query.page) {
      res.json({
        data: vehicles,
        pagination: {
          page,
          limit,
          total: countResult[0].total,
          totalPages: Math.ceil(countResult[0].total / limit)
        }
      });
    } else {
      // للتوافق مع الكود القديم
      res.json(vehicles);
    }
  } catch (error) {
    console.error('خطأ في جلب المركبات:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { 
      plate_number, make, model, year, status, assigned_driver, mileage, color,
      vin, fuel_type, engine_size, transmission, seats, purchase_date, purchase_price, notes, image
    } = req.body;
    const [result] = await pool.query(
      `INSERT INTO vehicles (
        plate_number, make, model, year, status, assigned_driver, mileage, color,
        vin, fuel_type, engine_size, transmission, seats, purchase_date, purchase_price, notes, image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        plate_number, make, model, year, status || 'active', assigned_driver, mileage || 0, color,
        vin, fuel_type, engine_size, transmission, seats, purchase_date || null, purchase_price || null, notes, image
      ]
    );
    res.status(201).json({ message: 'تم إضافة المركبة بنجاح', id: result.insertId });
  } catch (error) {
    console.error('خطأ في إضافة المركبة:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // بناء query ديناميكي للتحديث الجزئي
    const allowedFields = [
      'plate_number', 'make', 'model', 'year', 'status', 'assigned_driver', 
      'assigned_driver_id', 'assigned_driver_name', 'mileage', 'color',
      'vin', 'fuel_type', 'engine_size', 'transmission', 'seats', 
      'purchase_date', 'purchase_price', 'notes', 'image'
    ];
    
    const fieldsToUpdate = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updates)) {
      // تحويل assigned_driver_id إلى assigned_driver
      const fieldName = key === 'assigned_driver_id' ? 'assigned_driver' : key;
      
      if (allowedFields.includes(fieldName) || allowedFields.includes(key)) {
        fieldsToUpdate.push(`${fieldName} = ?`);
        values.push(value);
      }
    }
    
    if (fieldsToUpdate.length === 0) {
      return res.status(400).json({ message: 'لا توجد حقول للتحديث' });
    }
    
    values.push(id);
    
    await pool.query(
      `UPDATE vehicles SET ${fieldsToUpdate.join(', ')} WHERE id = ?`,
      values
    );
    
    res.json({ message: 'تم تحديث المركبة بنجاح' });
  } catch (error) {
    console.error('خطأ في تحديث المركبة:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM vehicles WHERE id = ?', [req.params.id]);
    res.json({ message: 'تم حذف المركبة بنجاح' });
  } catch (error) {
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
