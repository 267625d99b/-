/**
 * Search Routes - مسارات البحث الشامل
 */
const express = require('express');
const router = express.Router();

module.exports = (pool, auth) => {
  
  /**
   * البحث الشامل
   * GET /api/search?q=...&category=...&limit=...
   */
  router.get('/', auth, async (req, res) => {
    try {
      const { q, category, limit = 20 } = req.query;
      
      if (!q || q.length < 2) {
        return res.json({ results: [], total: 0 });
      }

      const searchQuery = `%${q.toLowerCase()}%`;
      const results = [];
      const maxPerCategory = Math.ceil(limit / 4);

      // البحث في السائقين
      if (!category || category === 'drivers') {
        const driversResult = await pool.query(`
          SELECT 
            id, name, phone, national_id, status,
            'drivers' as category
          FROM drivers
          WHERE 
            LOWER(name) LIKE $1 OR 
            phone LIKE $1 OR 
            national_id LIKE $1 OR
            LOWER(email) LIKE $1
          ORDER BY 
            CASE WHEN LOWER(name) LIKE $2 THEN 0 ELSE 1 END,
            name
          LIMIT $3
        `, [searchQuery, `${q.toLowerCase()}%`, maxPerCategory]);

        driversResult.rows.forEach(row => {
          results.push({
            id: row.id,
            title: row.name,
            subtitle: row.phone || row.national_id,
            category: 'drivers',
            status: row.status,
            data: row
          });
        });
      }

      // البحث في المركبات
      if (!category || category === 'vehicles') {
        const vehiclesResult = await pool.query(`
          SELECT 
            id, plate_number, brand, model, year, status,
            'vehicles' as category
          FROM vehicles
          WHERE 
            LOWER(plate_number) LIKE $1 OR 
            LOWER(brand) LIKE $1 OR 
            LOWER(model) LIKE $1 OR
            LOWER(vin) LIKE $1
          ORDER BY 
            CASE WHEN LOWER(plate_number) LIKE $2 THEN 0 ELSE 1 END,
            plate_number
          LIMIT $3
        `, [searchQuery, `${q.toLowerCase()}%`, maxPerCategory]);

        vehiclesResult.rows.forEach(row => {
          results.push({
            id: row.id,
            title: row.plate_number,
            subtitle: `${row.brand} ${row.model} ${row.year || ''}`.trim(),
            category: 'vehicles',
            status: row.status,
            data: row
          });
        });
      }

      // البحث في المدفوعات
      if (!category || category === 'payments') {
        const paymentsResult = await pool.query(`
          SELECT 
            p.id, p.amount, p.status, p.payment_date, p.payment_type,
            d.name as driver_name,
            'payments' as category
          FROM payments p
          LEFT JOIN drivers d ON p.driver_id = d.id
          WHERE 
            LOWER(d.name) LIKE $1 OR 
            CAST(p.amount AS TEXT) LIKE $1 OR
            LOWER(p.notes) LIKE $1
          ORDER BY p.payment_date DESC
          LIMIT $2
        `, [searchQuery, maxPerCategory]);

        paymentsResult.rows.forEach(row => {
          results.push({
            id: row.id,
            title: row.driver_name || 'مدفوعات',
            subtitle: `${Number(row.amount).toLocaleString('ar-SA')} ر.س - ${row.payment_type || 'دفعة'}`,
            category: 'payments',
            status: row.status,
            data: row
          });
        });
      }

      // البحث في العقود
      if (!category || category === 'contracts') {
        const contractsResult = await pool.query(`
          SELECT 
            c.id, c.contract_number, c.status, c.start_date, c.end_date,
            d.name as driver_name,
            'contracts' as category
          FROM contracts c
          LEFT JOIN drivers d ON c.driver_id = d.id
          WHERE 
            LOWER(c.contract_number) LIKE $1 OR 
            LOWER(d.name) LIKE $1
          ORDER BY c.created_at DESC
          LIMIT $2
        `, [searchQuery, maxPerCategory]);

        contractsResult.rows.forEach(row => {
          results.push({
            id: row.id,
            title: row.contract_number || `عقد #${row.id}`,
            subtitle: row.driver_name || 'عقد',
            category: 'contracts',
            status: row.status,
            data: row
          });
        });
      }

      // ترتيب النتائج حسب الأهمية
      results.sort((a, b) => {
        // الأولوية للنتائج التي تبدأ بنص البحث
        const aStartsWith = a.title.toLowerCase().startsWith(q.toLowerCase());
        const bStartsWith = b.title.toLowerCase().startsWith(q.toLowerCase());
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        return 0;
      });

      res.json({
        results: results.slice(0, limit),
        total: results.length,
        query: q
      });

    } catch (error) {
      console.error('خطأ في البحث:', error);
      res.status(500).json({ 
        message: 'خطأ في البحث', 
        error: error.message,
        results: []
      });
    }
  });

  /**
   * البحث السريع (اقتراحات)
   * GET /api/search/suggestions?q=...
   */
  router.get('/suggestions', auth, async (req, res) => {
    try {
      const { q } = req.query;
      
      if (!q || q.length < 1) {
        return res.json({ suggestions: [] });
      }

      const searchQuery = `${q.toLowerCase()}%`;
      const suggestions = [];

      // اقتراحات من أسماء السائقين
      const driversResult = await pool.query(`
        SELECT DISTINCT name FROM drivers
        WHERE LOWER(name) LIKE $1
        ORDER BY name
        LIMIT 5
      `, [searchQuery]);
      
      driversResult.rows.forEach(row => {
        suggestions.push({ text: row.name, type: 'driver' });
      });

      // اقتراحات من أرقام اللوحات
      const vehiclesResult = await pool.query(`
        SELECT DISTINCT plate_number FROM vehicles
        WHERE LOWER(plate_number) LIKE $1
        ORDER BY plate_number
        LIMIT 5
      `, [searchQuery]);
      
      vehiclesResult.rows.forEach(row => {
        suggestions.push({ text: row.plate_number, type: 'vehicle' });
      });

      res.json({ suggestions: suggestions.slice(0, 10) });

    } catch (error) {
      console.error('خطأ في الاقتراحات:', error);
      res.status(500).json({ suggestions: [] });
    }
  });

  /**
   * البحث المتقدم
   * POST /api/search/advanced
   */
  router.post('/advanced', auth, async (req, res) => {
    try {
      const { 
        query, 
        categories = [], 
        filters = {},
        dateFrom,
        dateTo,
        status,
        sortBy = 'relevance',
        page = 1,
        limit = 20
      } = req.body;

      if (!query || query.length < 2) {
        return res.json({ results: [], total: 0, page, pages: 0 });
      }

      const searchQuery = `%${query.toLowerCase()}%`;
      const results = [];
      const offset = (page - 1) * limit;

      // بناء استعلام ديناميكي حسب الفئات المحددة
      const searchCategories = categories.length > 0 ? categories : ['drivers', 'vehicles', 'payments'];

      for (const category of searchCategories) {
        let categoryResults = [];

        switch (category) {
          case 'drivers':
            const driversQuery = `
              SELECT 
                id, name, phone, national_id, status, email, city,
                created_at, 'drivers' as category
              FROM drivers
              WHERE 
                (LOWER(name) LIKE $1 OR phone LIKE $1 OR national_id LIKE $1)
                ${status ? 'AND status = $2' : ''}
                ${dateFrom ? `AND created_at >= '${dateFrom}'` : ''}
                ${dateTo ? `AND created_at <= '${dateTo}'` : ''}
              ORDER BY name
            `;
            const driversParams = status ? [searchQuery, status] : [searchQuery];
            const driversResult = await pool.query(driversQuery, driversParams);
            categoryResults = driversResult.rows.map(row => ({
              id: row.id,
              title: row.name,
              subtitle: row.phone,
              category: 'drivers',
              status: row.status,
              createdAt: row.created_at,
              data: row
            }));
            break;

          case 'vehicles':
            const vehiclesQuery = `
              SELECT 
                id, plate_number, brand, model, year, status, color,
                created_at, 'vehicles' as category
              FROM vehicles
              WHERE 
                (LOWER(plate_number) LIKE $1 OR LOWER(brand) LIKE $1 OR LOWER(model) LIKE $1)
                ${status ? 'AND status = $2' : ''}
              ORDER BY plate_number
            `;
            const vehiclesParams = status ? [searchQuery, status] : [searchQuery];
            const vehiclesResult = await pool.query(vehiclesQuery, vehiclesParams);
            categoryResults = vehiclesResult.rows.map(row => ({
              id: row.id,
              title: row.plate_number,
              subtitle: `${row.brand} ${row.model}`,
              category: 'vehicles',
              status: row.status,
              createdAt: row.created_at,
              data: row
            }));
            break;

          case 'payments':
            const paymentsQuery = `
              SELECT 
                p.id, p.amount, p.status, p.payment_date, p.payment_type,
                d.name as driver_name,
                p.created_at, 'payments' as category
              FROM payments p
              LEFT JOIN drivers d ON p.driver_id = d.id
              WHERE 
                (LOWER(d.name) LIKE $1 OR CAST(p.amount AS TEXT) LIKE $1)
                ${status ? 'AND p.status = $2' : ''}
                ${dateFrom ? `AND p.payment_date >= '${dateFrom}'` : ''}
                ${dateTo ? `AND p.payment_date <= '${dateTo}'` : ''}
              ORDER BY p.payment_date DESC
            `;
            const paymentsParams = status ? [searchQuery, status] : [searchQuery];
            const paymentsResult = await pool.query(paymentsQuery, paymentsParams);
            categoryResults = paymentsResult.rows.map(row => ({
              id: row.id,
              title: row.driver_name || 'مدفوعات',
              subtitle: `${Number(row.amount).toLocaleString('ar-SA')} ر.س`,
              category: 'payments',
              status: row.status,
              createdAt: row.created_at,
              data: row
            }));
            break;
        }

        results.push(...categoryResults);
      }

      // ترتيب النتائج
      if (sortBy === 'date') {
        results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      } else if (sortBy === 'name') {
        results.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
      }

      // تطبيق الصفحات
      const total = results.length;
      const paginatedResults = results.slice(offset, offset + limit);

      res.json({
        results: paginatedResults,
        total,
        page,
        pages: Math.ceil(total / limit),
        query
      });

    } catch (error) {
      console.error('خطأ في البحث المتقدم:', error);
      res.status(500).json({ 
        message: 'خطأ في البحث المتقدم', 
        error: error.message 
      });
    }
  });

  return router;
};
