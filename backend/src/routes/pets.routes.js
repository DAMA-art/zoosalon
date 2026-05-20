const express = require('express');
const router = express.Router();
const petsController = require('../controllers/pets.controller');
const { authMiddleware } = require('../middleware/auth');

// GET /api/pets/my - мои питомцы
router.get('/my', authMiddleware, petsController.getMyPets);

router.get('/', authMiddleware, petsController.getAll);

// GET /api/pets/:id - питомец по ID
router.get('/:id', authMiddleware, petsController.getById);

// POST /api/pets - создать питомца
router.post('/', authMiddleware, petsController.create);

// PUT /api/pets/:id - обновить питомца
router.put('/:id', authMiddleware, petsController.update);

// DELETE /api/pets/:id - удалить питомца
router.delete('/:id', authMiddleware, petsController.delete);

module.exports = router;