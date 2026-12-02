const express = require('express');
const router = express.Router();
const { getAllCars, addDummyCars, createCar, updateCar, uploadCarImage, deleteCar } = require('../controllers/carController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', getAllCars);
router.post('/seed', protect, adminOnly, addDummyCars);
router.post('/image', protect, adminOnly, uploadCarImage);
router.post('/', protect, adminOnly, createCar);
router.put('/:id', protect, adminOnly, updateCar);
router.delete('/:id', protect, adminOnly, deleteCar);

module.exports = router;
