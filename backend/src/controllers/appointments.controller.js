const db = require('../config/database');

const appointmentsController = {
  // Получить все записи (админ - все, клиент - свои)
  getAll: async (req, res) => {
    try {
      let query = `
        SELECT a.*, 
               u.email as client_email, u.full_name as client_name, u.phone_number as client_phone,
               p.name as pet_name, p.species as pet_species, p.breed as pet_breed,
               m.full_name as master_name,
               COALESCE(json_agg(
                 json_build_object(
                   'id', ad.id,
                   'service_id', ad.service_id,
                   'service_name', s.name,
                   'price', ad.price_at_time,
                   'is_completed', ad.is_completed,
                   'comment', ad.admin_comment
                 )
               ) FILTER (WHERE ad.id IS NOT NULL), '[]') as services_details
        FROM appointments a
        LEFT JOIN users u ON a.user_id = u.id
        LEFT JOIN pets p ON a.pet_id = p.id
        LEFT JOIN masters m ON a.master_id = m.id
        LEFT JOIN appointment_details ad ON a.id = ad.appointment_id
        LEFT JOIN services s ON ad.service_id = s.id
      `;
      
      const params = [];
      
      // Если клиент - показываем только его записи
      if (req.user.role === 'Client') {
        params.push(req.user.id);
        query += ` WHERE a.user_id = $${params.length}`;
      }
      
      query += ` GROUP BY a.id, u.email, u.full_name, u.phone_number, p.name, p.species, p.breed, m.full_name
                 ORDER BY a.appointment_date DESC`;

      const result = await db.query(query, params);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения записей:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Получить запись по ID (с полной информацией)
  getById: async (req, res) => {
    try {
      const { id } = req.params;

      const result = await db.query(`
        SELECT a.*,
               u.email as client_email, u.full_name as client_name, u.phone_number as client_phone,
               p.name as pet_name, p.species as pet_species, p.breed as pet_breed, p.age as pet_age,
               p.character_desc as pet_character, p.health_info as pet_health,
               m.full_name as master_name, m.specialization as master_specialization,
               COALESCE(json_agg(
                 json_build_object(
                   'id', ad.id,
                   'service_id', ad.service_id,
                   'service_name', s.name,
                   'price', ad.price_at_time,
                   'is_completed', ad.is_completed,
                   'completed_at', ad.completed_at,
                   'comment', ad.admin_comment
                 )
               ) FILTER (WHERE ad.id IS NOT NULL), '[]') as services_details,
               COALESCE(json_agg(
                 json_build_object(
                   'id', pay.id,
                   'amount', pay.amount,
                   'method', pay.payment_method,
                   'date', pay.payment_date,
                   'receipt', pay.receipt_number
                 )
               ) FILTER (WHERE pay.id IS NOT NULL), '[]') as payments,
               CASE WHEN rv.id IS NOT NULL THEN
                 json_build_object('rating', rv.rating, 'comment', rv.comment_text)
               ELSE NULL END as review
        FROM appointments a
        LEFT JOIN users u ON a.user_id = u.id
        LEFT JOIN pets p ON a.pet_id = p.id
        LEFT JOIN masters m ON a.master_id = m.id
        LEFT JOIN appointment_details ad ON a.id = ad.appointment_id
        LEFT JOIN services s ON ad.service_id = s.id
        LEFT JOIN payments pay ON a.id = pay.appointment_id
        LEFT JOIN reviews rv ON a.id = rv.appointment_id
        WHERE a.id = $1
        GROUP BY a.id, u.email, u.full_name, u.phone_number, 
                 p.name, p.species, p.breed, p.age, p.character_desc, p.health_info,
                 m.full_name, m.specialization, rv.id, rv.rating, rv.comment_text
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Запись не найдена' });
      }

      // Проверяем доступ (клиент видит только свои записи)
      const appointment = result.rows[0];
      if (req.user.role === 'Client' && appointment.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Доступ запрещён' });
      }

      res.json(appointment);
    } catch (err) {
      console.error('Ошибка получения записи:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Создать запись
  create: async (req, res) => {
    try {
      const { pet_id, master_id, appointment_date, service_ids, notes } = req.body;
      const userId = req.user.id;

      if (!pet_id || !appointment_date) {
        return res.status(400).json({ error: 'Питомец и дата обязательны' });
      }

      // Проверяем, что питомец принадлежит пользователю
      const petCheck = await db.query('SELECT id, owner_id FROM pets WHERE id = $1', [pet_id]);
      if (petCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Питомец не найден' });
      }
      if (petCheck.rows[0].owner_id !== userId) {
        return res.status(403).json({ error: 'Это не ваш питомец' });
      }

      // Создаём запись
      const result = await db.query(
        'INSERT INTO appointments (user_id, pet_id, master_id, appointment_date, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [userId, pet_id, master_id || null, appointment_date, notes || '']
      );

      const appointment = result.rows[0];

      // Добавляем выбранные услуги
      if (service_ids && service_ids.length > 0) {
        for (const serviceId of service_ids) {
          const serviceResult = await db.query('SELECT price FROM services WHERE id = $1', [serviceId]);
          if (serviceResult.rows.length > 0) {
            await db.query(
              'INSERT INTO appointment_details (appointment_id, service_id, price_at_time) VALUES ($1, $2, $3)',
              [appointment.id, serviceId, serviceResult.rows[0].price]
            );
          }
        }
      }

      console.log('✅ Запись создана, ID:', appointment.id);
      res.status(201).json(appointment);
    } catch (err) {
      console.error('Ошибка создания записи:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Обновить статус записи (админ)
  updateStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const validStatuses = ['pending', 'confirmed', 'waiting_queue', 'in_progress', 'completed', 'cancelled'];
      
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Недопустимый статус' });
      }

      const result = await db.query(
        'UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *',
        [status, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Запись не найдена' });
      }

      // При завершении отправляем уведомление
      if (status === 'completed') {
        const appt = result.rows[0];
        const petResult = await db.query('SELECT name FROM pets WHERE id = $1', [appt.pet_id]);
        const petName = petResult.rows[0]?.name || 'питомец';

        await db.query(
          'INSERT INTO notifications (user_id, title, message, type, related_id) VALUES ($1, $2, $3, $4, $5)',
          [appt.user_id, 'Процедуры завершены', `Все процедуры для ${petName} завершены. Заберите питомца и оплатите услуги.`, 'completed', id]
        );
      }

      console.log('✅ Статус записи обновлён, ID:', id, '→', status);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления статуса:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Обновить детали услуги (админ - отметить выполнение)
  updateDetail: async (req, res) => {
    try {
      const { detailId } = req.params;
      const { is_completed, admin_comment } = req.body;

      const result = await db.query(
        'UPDATE appointment_details SET is_completed = $1, completed_at = CASE WHEN $1 THEN CURRENT_TIMESTAMP ELSE NULL END, admin_comment = $2 WHERE id = $3 RETURNING *',
        [is_completed, admin_comment || null, detailId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Деталь записи не найдена' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления детали:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Отменить запись (клиент может отменить свою)
  cancel: async (req, res) => {
    try {
      const { id } = req.params;
      
      const apptCheck = await db.query('SELECT * FROM appointments WHERE id = $1', [id]);
      if (apptCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Запись не найдена' });
      }

      const appointment = apptCheck.rows[0];
      
      // Клиент может отменить только свою запись
      if (req.user.role === 'Client' && appointment.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Это не ваша запись' });
      }

      // Нельзя отменить завершённую запись
      if (appointment.status === 'completed') {
        return res.status(400).json({ error: 'Нельзя отменить завершённую запись' });
      }

      const result = await db.query(
        "UPDATE appointments SET status = 'cancelled' WHERE id = $1 RETURNING *",
        [id]
      );

      console.log('❌ Запись отменена, ID:', id);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка отмены записи:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Оставить отзыв
  addReview: async (req, res) => {
    try {
      const { id } = req.params; // appointment_id
      const { rating, comment_text } = req.body;

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Оценка от 1 до 5 обязательна' });
      }

      // Проверяем, что запись принадлежит пользователю и завершена
      const apptCheck = await db.query(
        'SELECT * FROM appointments WHERE id = $1 AND user_id = $2 AND status = $3',
        [id, req.user.id, 'completed']
      );

      if (apptCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Можно оставить отзыв только на свою завершённую запись' });
      }

      const result = await db.query(
        'INSERT INTO reviews (user_id, appointment_id, rating, comment_text) VALUES ($1, $2, $3, $4) RETURNING *',
        [req.user.id, id, rating, comment_text || '']
      );

      console.log('⭐ Отзыв оставлен, запись ID:', id);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(400).json({ error: 'Вы уже оставили отзыв на эту запись' });
      }
      console.error('Ошибка создания отзыва:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

    // Изменить время записи
  updateTime: async (req, res) => {
    try {
      const { id } = req.params;
      const { appointment_date } = req.body;

      if (!appointment_date) {
        return res.status(400).json({ error: 'Дата обязательна' });
      }

      const result = await db.query(
        'UPDATE appointments SET appointment_date = $1 WHERE id = $2 RETURNING *',
        [appointment_date, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Запись не найдена' });
      }

      console.log('⏰ Время записи изменено, ID:', id);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка изменения времени:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = appointmentsController;