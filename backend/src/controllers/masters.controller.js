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
      const { full_name, specialization, experience_years, description, certificates, work_schedule } = req.body;

      if (!full_name) {
        return res.status(400).json({ error: 'Имя мастера обязательно' });
      }

      const result = await db.query(
        'INSERT INTO masters (full_name, specialization, experience_years, description, certificates, work_schedule) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [full_name, specialization, experience_years || 0, description, JSON.stringify(certificates || []), JSON.stringify(work_schedule || {})]
      );

      console.log('✅ Мастер создан:', full_name);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка создания мастера:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Обновить мастера (админ)
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { full_name, specialization, experience_years, description, certificates, work_schedule, is_active } = req.body;

      const result = await db.query(
        'UPDATE masters SET full_name = $1, specialization = $2, experience_years = $3, description = $4, certificates = $5, work_schedule = $6, is_active = $7 WHERE id = $8 RETURNING *',
        [full_name, specialization, experience_years, description, JSON.stringify(certificates || []), JSON.stringify(work_schedule || {}), is_active, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Мастер не найден' });
      }

      console.log('✅ Мастер обновлён:', full_name);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления мастера:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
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
};

module.exports = mastersController;