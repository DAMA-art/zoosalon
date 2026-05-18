const db = require('../config/database');

const clientsController = {
  // Получить всех клиентов
  getAll: async (req, res) => {
    try {
      const result = await db.query(`
        SELECT u.id, u.email, u.phone_number, u.created_at, u.is_blocked,
               r.name as role_name,
               COUNT(DISTINCT p.id) as pets_count,
               COUNT(DISTINCT a.id) as appointments_count
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN pets p ON u.id = p.owner_id
        LEFT JOIN appointments a ON u.id = a.user_id
        WHERE r.name = 'Client'
        GROUP BY u.id, u.email, u.phone_number, u.created_at, u.is_blocked, r.name
        ORDER BY u.created_at DESC
      `);
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения клиентов:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Получить клиента по ID
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await db.query(
        'SELECT u.*, r.name as role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Клиент не найден' });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка получения клиента:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Заблокировать/разблокировать клиента
  toggleBlock: async (req, res) => {
    try {
      const { id } = req.params;
      const { is_blocked } = req.body;

      const result = await db.query(
        'UPDATE users SET is_blocked = $1 WHERE id = $2 RETURNING id, email, is_blocked',
        [is_blocked, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Клиент не найден' });
      }

      console.log('🔒 Статус блокировки изменён, ID:', id);
      res.json(result.rows[0]);
    } catch (err) {
      console.error('Ошибка блокировки:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = clientsController;