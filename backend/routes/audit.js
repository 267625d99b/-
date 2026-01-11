const express = require('express');
const { pool } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

// جلب سجل العمليات
router.get('/', auth, async (req, res) => {
  try {
    res.json([]);
  } catch (error) {
    console.error('خطأ في جلب سجل العمليات:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
