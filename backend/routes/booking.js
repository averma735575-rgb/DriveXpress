const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { quote, createBooking, verifyPayment, getBookings } = require('../controllers/bookingController');

router.post('/quote', quote);
router.post('/', protect, createBooking);
router.post('/verify-payment', protect, verifyPayment);
router.get('/', protect, getBookings);

module.exports = router;
