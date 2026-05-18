const express = require('express');
const router = express.Router();
const servicesController = require('../controllers/services.controller');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/services - все услуги (публичный)
router.get('/', servicesController.getAll);

// GET /api/services/:id - услуга по ID
router.get('/:id', servicesController.getById);

// POST /api/services - создать (админ)
router.post('/', authMiddleware, adminMiddleware, servicesController.create);

// PUT /api/services/:id - обновить (админ)
router.put('/:id', authMiddleware, adminMiddleware, servicesController.update);

// DELETE /api/services/:id - удалить (админ)
router.delete('/:id', authMiddleware, adminMiddleware, servicesController.delete);

module.exports = router;