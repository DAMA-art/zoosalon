const db = require('../config/database');

const servicesController = {
  // Получить все услуги (с фильтрацией)
  getAll: async (req, res) => {
    try {
      const { category, for_species } = req.query;
      
      let query = 'SELECT * FROM services WHERE is_active = TRUE';
      const params = [];

      if (category) {
        params.push(category);
        query += ` AND category = $${params.length}`;
      }

      if (for_species) {
        params.push(for_species);
        query += ` AND (for_species = $${params.length} OR for_species = 'all')`;
      }

      query += ' ORDER BY sort_order, category, name';

      const result = await db.query(query, params);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения услуг:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Получить услугу по ID
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await db.query('SELECT * FROM services WHERE id = $1', [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Услуга не найдена' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка получения услуги:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Создать услугу (админ)
  create: async (req, res) => {
    try {
      const { name, price, duration_minutes, description, full_description, category, for_species, sort_order } = req.body;

      if (!name || !price || !duration_minutes) {
        return res.status(400).json({ error: 'Название, цена и длительность обязательны' });
      }

      const result = await db.query(
        'INSERT INTO services (name, price, duration_minutes, description, full_description, category, for_species, sort_order) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
        [name, price, duration_minutes, description, full_description, category || 'basic', for_species || 'all', sort_order || 0]
      );

      console.log('✅ Услуга создана:', name);
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка создания услуги:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Обновить услугу (админ)
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, price, duration_minutes, description, full_description, category, for_species, sort_order, is_active } = req.body;

      const result = await db.query(
        'UPDATE services SET name = $1, price = $2, duration_minutes = $3, description = $4, full_description = $5, category = $6, for_species = $7, sort_order = $8, is_active = $9 WHERE id = $10 RETURNING *',
        [name, price, duration_minutes, description || '', full_description || '', category || 'basic', for_species || 'all', sort_order || 0, is_active !== false, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Услуга не найдена' });
      }

      console.log('✅ Услуга обновлена:', name);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка обновления услуги:', err.message);
      res.status(500).json({ error: err.message });
    }
  },

  // Удалить услугу (админ)
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      await db.query('UPDATE services SET is_active = FALSE WHERE id = $1', [id]);
      console.log('🗑️ Услуга деактивирована, ID:', id);
      res.json({ message: 'Услуга деактивирована' });
    } catch (err) {
      console.error('Ошибка удаления услуги:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = servicesController;