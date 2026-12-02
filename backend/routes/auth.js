// const express = require('express');
// const router = express.Router();
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');
// const User = require('../models/User');

// // 1. REGISTER ROUTE (Naya user banane ke liye)
// router.post('/register', async (req, res) => {
//     const { name, email, password } = req.body;

//     try {
//         // Check karein ki user pehle se toh nahi hai
//         let user = await User.findOne({ email });
//         if (user) return res.status(400).json({ message: "User pehle se exists karta hai!" });

//         user = new User({ name, email, password });

//         // Password ko encrypt (hash) karein
//         const salt = await bcrypt.genSalt(10);
//         user.password = await bcrypt.hash(password, salt);

//         await user.save();
//         res.status(201).json({ message: "Register successfully ho gaya!" });

//     } catch (err) {
//         res.status(500).json({ error: err.message });
//     }
// });

// // 2. LOGIN ROUTE (User verify karne ke liye)
// router.post('/login', async (req, res) => {
//     const { email, password } = req.body;

//     try {
//         const user = await User.findOne({ email });
//         if (!user) return res.status(400).json({ message: "Galat Email ya Password!" });

//         // Password match karein
//         const isMatch = await bcrypt.compare(password, user.password);
//         if (!isMatch) return res.status(400).json({ message: "Galat Email ya Password!" });

//         // Login hone par ek Token (JWT) generate karein
//         const token = jwt.sign({ id: user._index }, "DriveXpressSecretKey", { expiresIn: '1h' });
        
//         res.json({ token, user: { name: user.name, email: user.email }, message: "Login successful!" });

//     } catch (err) {
//         res.status(500).json({ error: err.message });
//     }
// });

// module.exports = router;

const express = require('express');
const router = express.Router();

// Controller ko import karein
const { registerUser, loginUser, sendRegistrationCode } = require('../controllers/authController');
const account = require('../controllers/accountController');
const { protect } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const User = require('../models/User');
const UserSession = require('../models/UserSession');

// Routes
router.post('/register', rateLimit({ max: 8 }), registerUser);
router.post('/login', rateLimit({ max: 8 }), loginUser);
router.post('/register/code/:channel', rateLimit({ max: 4, windowMs: 60 * 60 * 1000 }), sendRegistrationCode);
router.post('/password/forgot', rateLimit({ max: 4, windowMs: 60 * 60 * 1000 }), account.requestPasswordReset);
router.post('/password/reset', rateLimit({ max: 8 }), account.resetPassword);
router.post('/email/recover', rateLimit({ max: 4, windowMs: 60 * 60 * 1000 }), account.requestEmailRecovery);
router.post('/email/recover/confirm', rateLimit({ max: 8 }), account.recoverEmail);
router.post('/logout', protect, async (req, res) => {
    await UserSession.updateOne({ sessionId: req.authSessionId, user: req.user._id }, { $set: { revokedAt: new Date() } });
    res.json({ message: 'Signed out successfully.' });
});

module.exports = router;
