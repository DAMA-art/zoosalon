const db = require('../config/database');

const petsController = {
  // Получить питомцев пользователя
  getMyPets: async (req, res) => {
    try {
      const userId = req.user.id;
      
      const result = await db.query(
        'SELECT * FROM pets WHERE owner_id = $1 ORDER BY name',
        [userId]
      );
      
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения питомцев:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  getAll: async (req, res) => {
    try {
      const { owner_id } = req.query;
      let query = 'SELECT * FROM pets';
      const params = [];
      
      if (owner_id) {
        params.push(owner_id);
        query += ' WHERE owner_id = $1';
      }
      
      query += ' ORDER BY name';
      const result = await db.query(query, params);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения питомцев:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Получить питомца по ID
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await db.query(
        'SELECT p.*, u.full_name as owner_name, u.email as owner_email, u.phone_number as owner_phone FROM pets p JOIN users u ON p.owner_id = u.id WHERE p.id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Питомец не найден' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка получения питомца:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Создать питомца
  create: async (req, res) => {
    try {
      const userId = req.user.id;
      const { name, species, breed, birth_date, gender, weight_kg, character_desc, health_info } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Кличка обязательна' });
      }

      const result = await db.query(
        'INSERT INTO pets (owner_id, name, species, breed, birth_date, gender, weight_kg, character_desc, health_info) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
        [userId, name, species || 'dog', breed, birth_date || null, gender || 'unknown', weight_kg || null, character_desc || '', health_info || '']
      );

      console.log('✅ Питомец создан:', name);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка создания питомца:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Обновить питомца
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const { name, breed, birth_date, gender, weight_kg, character_desc, health_info } = req.body;

      // Проверяем, что питомец принадлежит пользователю
      const petCheck = await db.query('SELECT owner_id FROM pets WHERE id = $1', [id]);
      if (petCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Питомец не найден' });
      }
      if (petCheck.rows[0].owner_id !== userId) {
        return res.status(403).json({ error: 'Это не ваш питомец' });
      }

      const result = await db.query(
        'UPDATE pets SET name = $1, breed = $2, birth_date = $3, gender = $4, weight_kg = $5, character_desc = $6, health_info = $7, updated_at = CURRENT_TIMESTAMP WHERE id = $8 RETURNING *',
        [name, breed, birth_date, gender, weight_kg, character_desc, health_info, id]
      );

      console.log('✅ Питомец обновлён:', name);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления питомца:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Удалить питомца
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const petCheck = await db.query('SELECT owner_id FROM pets WHERE id = $1', [id]);
      if (petCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Питомец не найден' });
      }
      if (petCheck.rows[0].owner_id !== userId) {
        return res.status(403).json({ error: 'Это не ваш питомец' });
      }

      await db.query('DELETE FROM pets WHERE id = $1', [id]);

      console.log('🗑️ Питомец удалён, ID:', id);
      res.json({ message: 'Питомец удалён' });
    } catch (err) {
      console.error('Ошибка удаления питомца:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = petsController;