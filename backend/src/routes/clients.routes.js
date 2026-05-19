const express = require('express');
const router = express.Router();
const clientsController = require('../controllers/clients.controller');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/clients - все клиенты
router.get('/', authMiddleware, adminMiddleware, clientsController.getAll);

// GET /api/clients/:id - клиент по ID
router.get('/:id', authMiddleware, adminMiddleware, clientsController.getById);

module.exports = router;