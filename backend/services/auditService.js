const { pool } = require('../config/database');

// تسجيل عملية تسجيل الدخول
const logLogin = async (userId, username, ipAddress, userAgent, success) => {
  try {
    // يمكن إضافة جدول audit_logs لاحقاً
    console.log(`Login attempt: ${username} - ${success ? 'Success' : 'Failed'} - IP: ${ipAddress}`);
  } catch (error) {
    console.error('Error logging login:', error);
  }
};

// تسجيل عملية تسجيل الخروج
const logLogout = async (userId, ipAddress) => {
  try {
    console.log(`Logout: User ${userId} - IP: ${ipAddress}`);
  } catch (error) {
    console.error('Error logging logout:', error);
  }
};

module.exports = {
  logLogin,
  logLogout
};
