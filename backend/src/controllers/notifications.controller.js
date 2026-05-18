const db = require('../config/database');

const notificationsController = {
  // Получить уведомления пользователя
  getMyNotifications: async (req, res) => {
    try {
      const result = await db.query(
        'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
        [req.user.id]
      );
      res.json(result.rows);
    } catch (err) {
      console.error('Ошибка получения уведомлений:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Количество непрочитанных
  getUnreadCount: async (req, res) => {
    try {
      const result = await db.query(
        "SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND status = 'unread'",
        [req.user.id]
      );
      res.json({ unread_count: parseInt(result.rows[0].count) });
    } catch (err) {
      console.error('Ошибка подсчёта уведомлений:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Отметить как прочитанное
  markAsRead: async (req, res) => {
    try {
      const { id } = req.params;
      await db.query(
        "UPDATE notifications SET status = 'read' WHERE id = $1 AND user_id = $2",
        [id, req.user.id]
      );
      res.json({ message: 'Отмечено как прочитанное' });
    } catch (err) {
      console.error('Ошибка отметки уведомления:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },

  // Отметить все как прочитанные
  markAllAsRead: async (req, res) => {
    try {
      await db.query(
        "UPDATE notifications SET status = 'read' WHERE user_id = $1 AND status = 'unread'",
        [req.user.id]
      );
      res.json({ message: 'Все уведомления отмечены как прочитанные' });
    } catch (err) {
      console.error('Ошибка отметки всех уведомлений:', err.message);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  },
};

module.exports = notificationsController;