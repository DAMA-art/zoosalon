const express = require('express');
const router = express.Router();
const mastersController = require('../controllers/masters.controller');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/masters - все мастера (публичный)
router.get('/', mastersController.getAll);

// GET /api/masters/:id - мастер детально
router.get('/:id', mastersController.getById);

// POST /api/masters - создать (админ)
router.post('/', authMiddleware, adminMiddleware, mastersController.create);

// PUT /api/masters/:id - обновить (админ)
router.put('/:id', authMiddleware, adminMiddleware, mastersController.update);

// DELETE /api/masters/:id - удалить (админ)
router.delete('/:id', authMiddleware, adminMiddleware, mastersController.delete);

// GET /api/masters/:id/slots?date=YYYY-MM-DD
router.get('/:id/slots', mastersController.getSlots);

module.exports = router;