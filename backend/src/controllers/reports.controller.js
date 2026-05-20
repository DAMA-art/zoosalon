const db = require('../config/database');

const reportsController = {
  // Отчёт по выручке
  getRevenue: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          DATE_TRUNC('month', p.payment_date) AS period,
          s.name AS service_name,
          s.category,
          p.payment_method,
          COUNT(DISTINCT ad.id) AS completed_count,
          SUM(ad.price_at_time) AS revenue
        FROM payments p
        JOIN appointments a ON p.appointment_id = a.id
        JOIN appointment_details ad ON ad.appointment_id = a.id AND ad.is_completed = TRUE
        JOIN services s ON ad.service_id = s.id
        GROUP BY period, s.name, s.category, p.payment_method
        ORDER BY period DESC, revenue DESC
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения отчёта по выручке:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Отчёт по загрузке мастеров
  getMastersLoad: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          m.full_name AS master_name,
          m.specialization,
          COUNT(DISTINCT a.id) AS total_appointments,
          COUNT(CASE WHEN a.status = 'completed' THEN 1 END) AS completed,
          COUNT(CASE WHEN a.status = 'in_progress' THEN 1 END) AS in_progress,
          COALESCE(SUM(p.amount), 0) AS revenue,
          COALESCE(AVG(rv.rating), 0) AS avg_rating
        FROM masters m
        LEFT JOIN appointments a ON m.id = a.master_id
        LEFT JOIN payments p ON p.appointment_id = a.id
        LEFT JOIN reviews rv ON rv.appointment_id = a.id
        WHERE m.is_active = TRUE
        GROUP BY m.id, m.full_name, m.specialization
        ORDER BY revenue DESC
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения отчёта по мастерам:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Популярные услуги
  getPopularServices: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          s.name AS service_name,
          s.category,
          s.for_species,
          COUNT(ad.id) AS times_ordered,
          COUNT(CASE WHEN ad.is_completed THEN 1 END) AS times_completed,
          SUM(ad.price_at_time) AS total_earned
        FROM appointment_details ad
        JOIN services s ON ad.service_id = s.id
        GROUP BY s.id, s.name, s.category, s.for_species
        ORDER BY times_ordered DESC
        LIMIT 20
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения популярных услуг:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Постоянные клиенты
  getLoyalClients: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          u.email,
          u.full_name,
          u.phone_number,
          COUNT(DISTINCT a.id) AS total_visits,
          COUNT(DISTINCT p.id) AS pets_count,
          STRING_AGG(DISTINCT p.name, ', ') AS pets_names,
          COALESCE(SUM(pay.amount), 0) AS total_spent
        FROM users u
        JOIN appointments a ON u.id = a.user_id
        JOIN pets p ON a.pet_id = p.id
        LEFT JOIN payments pay ON pay.appointment_id = a.id
        GROUP BY u.id, u.email, u.full_name, u.phone_number
        HAVING COUNT(DISTINCT a.id) >= 2
        ORDER BY total_visits DESC
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения постоянных клиентов:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Отчёт по кассе
  getCashReport: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          sh.id AS shift_id,
          DATE(sh.opened_at) AS shift_date,
          u.full_name AS admin_name,
          sh.status,
          COALESCE(SUM(CASE WHEN p.payment_method = 'cash' THEN p.amount ELSE 0 END), 0) AS cash_total,
          COALESCE(SUM(CASE WHEN p.payment_method = 'card' THEN p.amount ELSE 0 END), 0) AS card_total,
          COALESCE(SUM(CASE WHEN p.payment_method = 'online' THEN p.amount ELSE 0 END), 0) AS online_total,
          COALESCE(SUM(p.amount), 0) AS grand_total,
          sh.opened_at,
          sh.closed_at
        FROM shifts sh
        LEFT JOIN users u ON sh.admin_id = u.id
        LEFT JOIN payments p ON p.shift_id = sh.id
        GROUP BY sh.id, sh.opened_at, sh.closed_at, sh.status, u.full_name
        ORDER BY sh.opened_at DESC
        LIMIT 30
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения отчёта по кассе:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Сводка для дашборда
  getDashboard: async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const stats = await Promise.all([
        db.query("SELECT COUNT(*) as count FROM appointments WHERE DATE(appointment_date) = $1", [today]),
        db.query("SELECT COUNT(*) as count FROM appointments WHERE status IN ('pending', 'confirmed', 'in_progress')"),
        db.query("SELECT COUNT(*) as count FROM pets"),
        db.query("SELECT COUNT(*) as count FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'Client')"),
        db.query("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE DATE(payment_date) = $1", [today]),
        db.query("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE)"),
      ]);

      res.json({
        today_appointments: parseInt(stats[0].rows[0].count),
        active_appointments: parseInt(stats[1].rows[0].count),
        total_pets: parseInt(stats[2].rows[0].count),
        total_clients: parseInt(stats[3].rows[0].count),
        today_revenue: parseFloat(stats[4].rows[0].total),
        month_revenue: parseFloat(stats[5].rows[0].total),
      });
    } catch (err) {
      console.error('Ошибка получения сводки:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Открыть смену (админ)
  openShift: async (req, res) => {
    try {
      // Проверяем, нет ли открытой смены
      const openShift = await db.query("SELECT id FROM shifts WHERE status = 'open'");
      if (openShift.rows.length > 0) {
        return res.status(400).json({ error: 'Уже есть открытая смена' });
      }

      const result = await db.query(
        'INSERT INTO shifts (admin_id) VALUES ($1) RETURNING *',
        [req.user.id]
      );

      console.log('🔓 Смена открыта, ID:', result.rows[0].id);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка открытия смены:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Закрыть смену (админ)
  closeShift: async (req, res) => {
    try {
      const openShift = await db.query("SELECT * FROM shifts WHERE status = 'open'");
      if (openShift.rows.length === 0) {
        return res.status(400).json({ error: 'Нет открытой смены' });
      }

      const shift = openShift.rows[0];

      // Подсчитываем итоги
      const totals = await db.query(`
        SELECT 
          COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN amount ELSE 0 END), 0) as cash,
          COALESCE(SUM(CASE WHEN payment_method = 'card' THEN amount ELSE 0 END), 0) as card,
          COALESCE(SUM(CASE WHEN payment_method = 'online' THEN amount ELSE 0 END), 0) as online
        FROM payments
        WHERE payment_date >= $1 AND (shift_id IS NULL OR shift_id = $2)
      `, [shift.opened_at, shift.id]);

      const result = await db.query(
        'UPDATE shifts SET status = $1, closed_at = CURRENT_TIMESTAMP, total_cash = $2, total_card = $3, total_online = $4 WHERE id = $5 RETURNING *',
        ['closed', totals.rows[0].cash, totals.rows[0].card, totals.rows[0].online, shift.id]
      );

      // Привязываем платежи к смене
      await db.query(
        'UPDATE payments SET shift_id = $1 WHERE payment_date >= $2 AND shift_id IS NULL',
        [shift.id, shift.opened_at]
      );

      console.log('🔒 Смена закрыта, ID:', shift.id);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка закрытия смены:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Добавить оплату
  addPayment: async (req, res) => {
    try {
      const { appointment_id, amount, payment_method } = req.body;

      if (!appointment_id || !amount || !payment_method) {
        return res.status(400).json({ error: 'Все поля обязательны' });
      }

      // Находим открытую смену
      const shift = await db.query("SELECT id FROM shifts WHERE status = 'open'");
      const shiftId = shift.rows.length > 0 ? shift.rows[0].id : null;

      const receiptNumber = 'CHK-' + new Date().getFullYear() + '-' + 
        String(Math.floor(Math.random() * 10000)).padStart(4, '0');

      const result = await db.query(
        'INSERT INTO payments (appointment_id, amount, payment_method, receipt_number, shift_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [appointment_id, amount, payment_method, receiptNumber, shiftId]
      );

      console.log('💰 Оплата принята:', amount, '₽');
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка добавления оплаты:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

    // Сегодняшняя касса
  getTodayCash: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          p.payment_method,
          COUNT(*) as count,
          SUM(p.amount) as total
        FROM payments p
        WHERE DATE(p.payment_date) = CURRENT_DATE
        GROUP BY p.payment_method
        ORDER BY total DESC
      `);

      const totalResult = await db.query(
        'SELECT COALESCE(SUM(amount), 0) as grand_total FROM payments WHERE DATE(payment_date) = CURRENT_DATE'
      );

      res.json({
        date: new Date().toISOString().split('T')[0],
        payments: result.rows,
        grand_total: parseFloat(totalResult.rows[0].grand_total),
      });
    } catch (err) {
      console.error('Ошибка получения кассы:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // История кассы по дням
  getCashHistory: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          DATE(p.payment_date) as date,
          p.payment_method,
          COUNT(*) as count,
          SUM(p.amount) as total
        FROM payments p
        GROUP BY DATE(p.payment_date), p.payment_method
        ORDER BY date DESC
        LIMIT 50
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения истории кассы:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = reportsController;