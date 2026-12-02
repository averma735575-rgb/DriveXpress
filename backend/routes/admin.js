const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const Car = require('../models/Car');
const {
  overview, listBookings, updateBooking, listCustomers, setCustomerActive, customerBookings, listSupportRequests, updateSupportRequest,
  listMessages, updateMessage, deleteMessage, listDrivers, saveDriver, deleteDriver,
  listOffers, saveOffer, deleteOffer, getSettings, saveSettings,
} = require('../controllers/adminController');
const account = require('../controllers/accountController');
const { createCar, updateCar, uploadCarImage, deleteCar } = require('../controllers/carController');

router.use(protect, adminOnly);

router.get('/overview', overview);
router.get('/cars', async (req, res) => {
  try { res.json(await Car.find().sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Unable to load cars.' }); }
});
router.post('/cars', createCar);
router.post('/cars/image', uploadCarImage);
router.put('/cars/:id', updateCar);
router.delete('/cars/:id', deleteCar);
router.get('/categories', async (req, res) => {
  try {
    const grouped = await Car.aggregate([{ $group: { _id: '$category', total: { $sum: 1 }, available: { $sum: { $cond: ['$available', 1, 0] } } } }]);
    const categories = ['SUV', 'EV', 'Sedan', 'Hatchback', 'Luxury'].map((name) => ({ name, total: grouped.find((item) => item._id === name)?.total || 0, available: grouped.find((item) => item._id === name)?.available || 0 }));
    res.json(categories);
  } catch (error) { res.status(500).json({ message: 'Unable to load categories.' }); }
});
router.get('/bookings', listBookings);
router.patch('/bookings/:id', updateBooking);
router.get('/customers', listCustomers);
router.get('/customers/:id/bookings', customerBookings);
router.get('/support', listSupportRequests);
router.patch('/support/:id', updateSupportRequest);
router.get('/customers/:id/documents', account.adminListDocuments);
router.patch('/documents/:id/review', account.adminReviewDocuments);
router.get('/documents/:id/download', account.downloadDocument);
router.patch('/customers/:id/active', setCustomerActive);
router.get('/messages', listMessages);
router.patch('/messages/:id', updateMessage);
router.delete('/messages/:id', deleteMessage);
router.get('/drivers', listDrivers);
router.post('/drivers', saveDriver);
router.put('/drivers/:id', saveDriver);
router.delete('/drivers/:id', deleteDriver);
router.get('/offers', listOffers);
router.post('/offers', saveOffer);
router.put('/offers/:id', saveOffer);
router.delete('/offers/:id', deleteOffer);
router.get('/settings', getSettings);
router.put('/settings', saveSettings);

module.exports = router;
