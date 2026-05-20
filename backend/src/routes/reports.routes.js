const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reports.controller');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/reports/dashboard - сводка
router.get('/dashboard', authMiddleware, adminMiddleware, reportsController.getDashboard);

// GET /api/reports/revenue - выручка
router.get('/revenue', authMiddleware, adminMiddleware, reportsController.getRevenue);

// GET /api/reports/masters-load - загрузка мастеров
router.get('/masters-load', authMiddleware, adminMiddleware, reportsController.getMastersLoad);

// GET /api/reports/popular-services - популярные услуги
router.get('/popular-services', authMiddleware, adminMiddleware, reportsController.getPopularServices);

// GET /api/reports/loyal-clients - постоянные клиенты
router.get('/loyal-clients', authMiddleware, adminMiddleware, reportsController.getLoyalClients);

// GET /api/reports/cash - касса
router.get('/cash', authMiddleware, adminMiddleware, reportsController.getCashReport);

// POST /api/reports/shift/open - открыть смену
router.post('/shift/open', authMiddleware, adminMiddleware, reportsController.openShift);

// POST /api/reports/shift/close - закрыть смену
router.post('/shift/close', authMiddleware, adminMiddleware, reportsController.closeShift);

// POST /api/reports/payment - добавить оплату
router.post('/payment', authMiddleware, adminMiddleware, reportsController.addPayment);

// GET /api/reports/today-cash - касса за сегодня
router.get('/today-cash', authMiddleware, adminMiddleware, reportsController.getTodayCash);

// GET /api/reports/cash-history - история кассы
router.get('/cash-history', authMiddleware, adminMiddleware, reportsController.getCashHistory);

module.exports = router;