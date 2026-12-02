const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { fallthrough: false, maxAge: '1d' }));

// Database Connection
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/drivexpress";
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB Database se connection successful ho gaya! ✅'))
  .catch((err) => console.log("DB Connection Error: ", err));

// Testing Route
app.get("/", (req, res) => {
    res.send("DriveXpress Backend Running 🚀");
});

// Asali Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/account', require('./routes/account'));
app.use('/api/cars', require('./routes/car'));
app.use('/api/bookings', require('./routes/booking'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/offers', require('./controllers/adminController').listPublicOffers);
app.get('/api/site-settings', require('./controllers/adminController').getSettings);

app.use((req, res) => res.status(404).json({ message: 'API route not found.' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

// Server Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend Server running on port ${PORT} 🚀`));
