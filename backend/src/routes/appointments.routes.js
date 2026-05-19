const express = require('express');
const router = express.Router();
const appointmentsController = require('../controllers/appointments.controller');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/appointments - все записи
router.get('/', authMiddleware, appointmentsController.getAll);

// GET /api/appointments/:id - запись детально
router.get('/:id', authMiddleware, appointmentsController.getById);

// POST /api/appointments - создать запись
router.post('/', authMiddleware, appointmentsController.create);

// PATCH /api/appointments/:id/status - обновить статус (админ)
router.patch('/:id/status', authMiddleware, adminMiddleware, appointmentsController.updateStatus);

// PATCH /api/appointments/detail/:detailId - обновить деталь услуги (админ)
router.patch('/detail/:detailId', authMiddleware, adminMiddleware, appointmentsController.updateDetail);

// PATCH /api/appointments/:id/cancel - отменить запись
router.patch('/:id/cancel', authMiddleware, appointmentsController.cancel);

// POST /api/appointments/:id/review - оставить отзыв
router.post('/:id/review', authMiddleware, appointmentsController.addReview);

// PATCH /api/appointments/:id/time - изменить время
router.patch('/:id/time', authMiddleware, adminMiddleware, appointmentsController.updateTime);

module.exports = router;