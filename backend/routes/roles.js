const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

// جلب جميع الأدوار
router.get('/', auth, async (req, res) => {
  try {
    const [roles] = await pool.query(`
      SELECT r.*, 
             (SELECT COUNT(*) FROM users WHERE role_id = r.id) as users_count
      FROM roles r
      ORDER BY r.id
    `);
    res.json(roles);
  } catch (error) {
    console.error('خطأ في جلب الأدوار:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// جلب دور واحد مع صلاحياته
router.get('/:id', auth, async (req, res) => {
  try {
    const [roles] = await pool.query('SELECT * FROM roles WHERE id = ?', [req.params.id]);
    
    if (roles.length === 0) {
      return res.status(404).json({ message: 'الدور غير موجود' });
    }

    // جلب صلاحيات الدور
    const [permissions] = await pool.query(`
      SELECT p.* FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `, [req.params.id]);

    res.json({ ...roles[0], permissions });
  } catch (error) {
    console.error('خطأ في جلب الدور:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// إضافة دور جديد
router.post('/', auth, async (req, res) => {
  try {
    const { name, name_ar, description, permissions } = req.body;

    // التحقق من عدم وجود دور بنفس الاسم
    const [existing] = await pool.query('SELECT id FROM roles WHERE name = ?', [name]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'يوجد دور بنفس الاسم' });
    }

    // إضافة الدور
    const [result] = await pool.query(
      'INSERT INTO roles (name, name_ar, description, is_system) VALUES (?, ?, ?, FALSE)',
      [name, name_ar, description]
    );

    const roleId = result.insertId;

    // إضافة الصلاحيات إذا وجدت
    if (permissions && permissions.length > 0) {
      const values = permissions.map(permId => [roleId, permId]);
      await pool.query(
        'INSERT INTO role_permissions (role_id, permission_id) VALUES ?',
        [values]
      );
    }

    res.status(201).json({ message: 'تم إضافة الدور بنجاح', id: roleId });
  } catch (error) {
    console.error('خطأ في إضافة الدور:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تحديث دور
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, name_ar, description, permissions } = req.body;
    const roleId = req.params.id;

    // التحقق من أن الدور ليس نظامياً
    const [role] = await pool.query('SELECT is_system FROM roles WHERE id = ?', [roleId]);
    if (role.length === 0) {
      return res.status(404).json({ message: 'الدور غير موجود' });
    }

    // تحديث بيانات الدور
    await pool.query(
      'UPDATE roles SET name = ?, name_ar = ?, description = ? WHERE id = ?',
      [name, name_ar, description, roleId]
    );

    // تحديث الصلاحيات
    if (permissions !== undefined) {
      // حذف الصلاحيات القديمة
      await pool.query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);

      // إضافة الصلاحيات الجديدة
      if (permissions.length > 0) {
        const values = permissions.map(permId => [roleId, permId]);
        await pool.query(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES ?',
          [values]
        );
      }
    }

    res.json({ message: 'تم تحديث الدور بنجاح' });
  } catch (error) {
    console.error('خطأ في تحديث الدور:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// حذف دور
router.delete('/:id', auth, async (req, res) => {
  try {
    const roleId = req.params.id;

    // التحقق من أن الدور ليس نظامياً
    const [role] = await pool.query('SELECT is_system FROM roles WHERE id = ?', [roleId]);
    if (role.length === 0) {
      return res.status(404).json({ message: 'الدور غير موجود' });
    }
    if (role[0].is_system) {
      return res.status(400).json({ message: 'لا يمكن حذف دور نظامي' });
    }

    // التحقق من عدم وجود مستخدمين مرتبطين
    const [users] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role_id = ?', [roleId]);
    if (users[0].count > 0) {
      return res.status(400).json({ message: 'لا يمكن حذف دور مرتبط بمستخدمين' });
    }

    // حذف الصلاحيات المرتبطة
    await pool.query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);

    // حذف الدور
    await pool.query('DELETE FROM roles WHERE id = ?', [roleId]);

    res.json({ message: 'تم حذف الدور بنجاح' });
  } catch (error) {
    console.error('خطأ في حذف الدور:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// جلب جميع الصلاحيات
router.get('/permissions/all', auth, async (req, res) => {
  try {
    const [permissions] = await pool.query(`
      SELECT * FROM permissions ORDER BY module, name
    `);
    
    // تجميع الصلاحيات حسب الموديول
    const grouped = permissions.reduce((acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push(perm);
      return acc;
    }, {});

    res.json({ permissions, grouped });
  } catch (error) {
    console.error('خطأ في جلب الصلاحيات:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// تعيين صلاحيات لدور
router.post('/:id/permissions', auth, async (req, res) => {
  try {
    const { permissions } = req.body;
    const roleId = req.params.id;

    // حذف الصلاحيات القديمة
    await pool.query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);

    // إضافة الصلاحيات الجديدة
    if (permissions && permissions.length > 0) {
      const values = permissions.map(permId => [roleId, permId]);
      await pool.query(
        'INSERT INTO role_permissions (role_id, permission_id) VALUES ?',
        [values]
      );
    }

    res.json({ message: 'تم تحديث الصلاحيات بنجاح' });
  } catch (error) {
    console.error('خطأ في تحديث الصلاحيات:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// جلب صلاحيات المستخدم الحالي
router.get('/my/permissions', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // جلب دور المستخدم
    const [user] = await pool.query('SELECT role_id, role FROM users WHERE id = ?', [userId]);
    
    if (user.length === 0) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }

    // إذا كان admin، له كل الصلاحيات
    if (user[0].role === 'admin') {
      const [allPermissions] = await pool.query('SELECT name FROM permissions');
      return res.json({ 
        role: 'admin',
        permissions: allPermissions.map(p => p.name),
        isAdmin: true
      });
    }

    // جلب صلاحيات الدور
    const [permissions] = await pool.query(`
      SELECT p.name FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `, [user[0].role_id]);

    res.json({
      role: user[0].role,
      permissions: permissions.map(p => p.name),
      isAdmin: false
    });
  } catch (error) {
    console.error('خطأ في جلب صلاحيات المستخدم:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
