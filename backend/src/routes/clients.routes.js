const express = require('express');
const router = express.Router();
const clientsController = require('../controllers/clients.controller');
const authMiddleware = require('../middleware/auth');

// GET /api/clients - Получить всех клиентов
router.get('/', authMiddleware, clientsController.getAll);

// GET /api/clients/:id - Получить клиента по ID
router.get('/:id', authMiddleware, clientsController.getById);

// PATCH /api/clients/:id/block - Заблокировать/разблокировать
router.patch('/:id/block', authMiddleware, clientsController.toggleBlock);

module.exports = router;