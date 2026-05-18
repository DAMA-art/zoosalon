const express = require('express');
const router = express.Router();
const notificationsController = require('../controllers/notifications.controller');
const { authMiddleware } = require('../middleware/auth');

// GET /api/notifications - мои уведомления
router.get('/', authMiddleware, notificationsController.getMyNotifications);

// GET /api/notifications/unread-count - количество непрочитанных
router.get('/unread-count', authMiddleware, notificationsController.getUnreadCount);

// PATCH /api/notifications/:id/read - отметить прочитанным
router.patch('/:id/read', authMiddleware, notificationsController.markAsRead);

// PATCH /api/notifications/read-all - отметить все прочитанными
router.patch('/read-all', authMiddleware, notificationsController.markAllAsRead);

module.exports = router;