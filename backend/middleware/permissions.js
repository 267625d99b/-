const { pool } = require('../config/database');

// جلب صلاحيات المستخدم
const getUserPermissions = async (userId) => {
  try {
    // إرجاع صلاحيات افتراضية
    return [
      { name: 'view_dashboard' },
      { name: 'view_drivers' },
      { name: 'view_vehicles' },
      { name: 'view_payments' },
      { name: 'view_reports' }
    ];
  } catch (error) {
    console.error('Error getting user permissions:', error);
    return [];
  }
};

// جلب دور المستخدم
const getUserRole = async (userId) => {
  try {
    const [users] = await pool.query(
      'SELECT role FROM users WHERE id = ?',
      [userId]
    );
    
    if (users.length === 0) return null;
    
    return {
      name: users[0].role,
      name_ar: users[0].role === 'admin' ? 'مدير' : 'مستخدم'
    };
  } catch (error) {
    console.error('Error getting user role:', error);
    return null;
  }
};

// middleware للتحقق من الصلاحية
const checkPermission = (permission) => {
  return async (req, res, next) => {
    try {
      const permissions = await getUserPermissions(req.user.id);
      const hasPermission = permissions.some(p => p.name === permission);
      
      if (!hasPermission && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'ليس لديك صلاحية للقيام بهذا الإجراء' });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ message: 'خطأ في التحقق من الصلاحيات' });
    }
  };
};

module.exports = {
  getUserPermissions,
  getUserRole,
  checkPermission
};
