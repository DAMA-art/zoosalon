const db = require('../config/database');

const mastersController = {
  // Получить всех мастеров (для главной страницы)
  getAll: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT m.*,
               COUNT(DISTINCT a.id) as total_appointments,
               COUNT(CASE WHEN a.status = 'completed' THEN 1 END) as completed_count,
               COALESCE(AVG(r.rating), 0) as avg_rating
        FROM masters m
        LEFT JOIN appointments a ON m.id = a.master_id
        LEFT JOIN reviews r ON r.appointment_id = a.id
        WHERE m.is_active = TRUE
        GROUP BY m.id
        ORDER BY m.experience_years DESC
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения мастеров:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Получить мастера по ID (подробная информация)
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      
      const result = await db.query(`
        SELECT m.*,
               COUNT(DISTINCT a.id) as total_appointments,
               COUNT(CASE WHEN a.status = 'completed' THEN 1 END) as completed_count,
               COALESCE(AVG(r.rating), 0) as avg_rating,
               COUNT(DISTINCT r.id) as reviews_count
        FROM masters m
        LEFT JOIN appointments a ON m.id = a.master_id
        LEFT JOIN reviews r ON r.appointment_id = a.id
        WHERE m.id = $1
        GROUP BY m.id
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Мастер не найден' });
      }

      // Получаем отзывы о мастере
      const reviewsResult = await db.query(`
        SELECT r.*, u.full_name as client_name, p.name as pet_name
        FROM reviews r
        JOIN appointments a ON r.appointment_id = a.id
        JOIN users u ON r.user_id = u.id
        JOIN pets p ON a.pet_id = p.id
        WHERE a.master_id = $1
        ORDER BY r.created_at DESC
        LIMIT 10
      `, [id]);

      const master = result.rows[0];
      master.reviews = reviewsResult.rows;

      res.json(master);
    } catch (err) {
      console.error('Ошибка получения мастера:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Создать мастера (админ)
  create: async (req, res) => {
    try {
      const { full_name, specialization, experience_years, description, work_schedule } = req.body;

      if (!full_name) {
        return res.status(400).json({ error: 'Имя мастера обязательно' });
      }

      const ws = typeof work_schedule === 'string' ? work_schedule : JSON.stringify(work_schedule || {});

      const result = await db.query(
        'INSERT INTO masters (full_name, specialization, experience_years, description, work_schedule, is_active) VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING *',
        [full_name, specialization || '', experience_years || 0, description || '', ws]
      );

      console.log('✅ Мастер создан:', full_name);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка создания мастера:', err.message);
      res.status(500).json({ error: err.message });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { full_name, specialization, experience_years, description, work_schedule, is_active } = req.body;

      const ws = typeof work_schedule === 'string' ? work_schedule : JSON.stringify(work_schedule || {});

      const result = await db.query(
        'UPDATE masters SET full_name = $1, specialization = $2, experience_years = $3, description = $4, work_schedule = $5, is_active = $6 WHERE id = $7 RETURNING *',
        [full_name, specialization || '', experience_years || 0, description || '', ws, is_active !== false, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Мастер не найден' });
      }

      console.log('✅ Мастер обновлён:', full_name);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления мастера:', err.message);
      res.status(500).json({ error: err.message });
    }
  },

  // Удалить мастера (админ)
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      
      // Проверяем, есть ли активные записи
      const activeApps = await db.query(
        "SELECT COUNT(*) as count FROM appointments WHERE master_id = $1 AND status IN ('pending', 'confirmed', 'in_progress')",
        [id]
      );

      if (activeApps.rows[0].count > 0) {
        return res.status(400).json({ error: 'У мастера есть активные записи. Завершите их перед удалением.' });
      }

      await db.query('UPDATE masters SET is_active = FALSE WHERE id = $1', [id]);

      console.log('🗑️ Мастер деактивирован, ID:', id);
      res.json({ message: 'Мастер деактивирован' });
    } catch (err) {
      console.error('Ошибка удаления мастера:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

    // Получить свободные окна мастера на дату
  getSlots: async (req, res) => {
    try {
      const { id } = req.params;
      const { date } = req.query; // YYYY-MM-DD

      if (!date) return res.status(400).json({ error: 'Укажите дату' });

      // Получаем мастера
      const masterResult = await db.query('SELECT * FROM masters WHERE id = $1', [id]);
      if (masterResult.rows.length === 0) return res.status(404).json({ error: 'Мастер не найден' });

      const master = masterResult.rows[0];
      const schedule = typeof master.work_schedule === 'string' ? JSON.parse(master.work_schedule) : master.work_schedule;
      
      // Определяем день недели
      const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      const dayOfWeek = dayNames[new Date(date).getDay()];
      const daySchedule = schedule[dayOfWeek] || 'выходной';

      if (daySchedule === 'выходной') {
        return res.json({ date, day: dayOfWeek, schedule: 'выходной', slots: [], message: 'У мастера выходной' });
      }

      // Парсим время работы
      const [startTime, endTime] = daySchedule.split('-');
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);

      // Получаем занятые записи на эту дату
      const appointments = await db.query(
        `SELECT appointment_date, COALESCE(SUM(s.duration_minutes), 0) as total_duration
         FROM appointments a
         LEFT JOIN appointment_details ad ON a.id = ad.appointment_id
         LEFT JOIN services s ON ad.service_id = s.id
         WHERE a.master_id = $1 
           AND DATE(a.appointment_date) = $2 
           AND a.status NOT IN ('cancelled')
         GROUP BY a.id, a.appointment_date
         ORDER BY a.appointment_date`,
        [id, date]
      );

      // Генерируем слоты по 30 минут
      const slots = [];
      let currentMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      while (currentMinutes + 30 <= endMinutes) {
        const slotStart = `${String(Math.floor(currentMinutes / 60)).padStart(2, '0')}:${String(currentMinutes % 60).padStart(2, '0')}`;
        const slotEnd = `${String(Math.floor((currentMinutes + 30) / 60)).padStart(2, '0')}:${String((currentMinutes + 30) % 60).padStart(2, '0')}`;
        
        // Проверяем, занят ли слот
        let isBusy = false;
        for (const app of appointments.rows) {
          const appTime = new Date(app.appointment_date);
          const appStart = appTime.getHours() * 60 + appTime.getMinutes();
          const appEnd = appStart + (app.total_duration || 60);
          
          if (currentMinutes < appEnd && (currentMinutes + 30) > appStart) {
            isBusy = true;
            break;
          }
        }

        slots.push({
          time: `${slotStart}-${slotEnd}`,
          startMinutes: currentMinutes,
          is_busy: isBusy,
        });

        currentMinutes += 30;
      }

      res.json({
        date,
        day: dayOfWeek,
        schedule: daySchedule,
        slots,
        busy_slots: slots.filter(s => s.is_busy).length,
        free_slots: slots.filter(s => !s.is_busy).length,
      });
    } catch (err) {
      console.error('Ошибка получения слотов:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = mastersController;