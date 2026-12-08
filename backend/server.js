const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
mongoose.set('bufferCommands', false);
const allowedOrigins = new Set(
  [
    'https://drive-xpress.vercel.app',
    ...(process.env.CORS_ORIGINS || '').split(','),
  ].map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean),
);

// Middlewares
app.use(cors({
  origin(origin, callback) {
    const isLocalDevelopmentOrigin = process.env.NODE_ENV !== 'production'
      && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin || '');
    if (!origin || allowedOrigins.has(origin) || isLocalDevelopmentOrigin) return callback(null, true);
    const error = new Error('Origin is not allowed by CORS.');
    error.status = 403;
    return callback(error);
  },
}));
app.use(express.json({ limit: '12mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { fallthrough: false, maxAge: '1d' }));
app.get('/api/health', (req, res) => {
  const databaseStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const database = databaseStates[mongoose.connection.readyState] || 'unknown';
  const ready = database === 'connected';
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'degraded', database });
});
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Database is unavailable. Please try again shortly.' });
  }
  next();
});

// Database Connection
const MONGO_URI = process.env.MONGO_URI;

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
  const databaseUnavailable = mongoose.connection.readyState !== 1;
  const status = err.status
    || (databaseUnavailable ? 503 : null)
    || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : null)
    || (err.code === 11000 ? 409 : 500);
  console.error('Request failed.', {
    method: req.method,
    path: req.path,
    status,
    error: err.name || 'Error',
    code: typeof err.code === 'string' || typeof err.code === 'number' ? err.code : undefined,
  });
  let message = 'Something went wrong on the server.';
  if (status === 403) message = 'Origin is not allowed by CORS.';
  else if (status === 503) message = 'Database is unavailable. Please try again shortly.';
  else if (err.expose) message = err.message;
  else if (status === 400) message = 'Invalid request.';
  else if (status === 409) message = 'A record with these details already exists.';
  res.status(status).json({ message });
});

const PORT = process.env.PORT || 5000;
const DB_RETRY_DELAY_MS = 5000;

async function connectToDatabase() {
  if (!MONGO_URI) {
    console.error('MONGO_URI is required to connect to MongoDB Atlas.');
    return;
  }

  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: DB_RETRY_DELAY_MS });
    console.log('MongoDB Atlas connection successful.');
  } catch (error) {
    console.error(`MongoDB connection failed (${error.code || error.name}). Retrying in ${DB_RETRY_DELAY_MS / 1000}s.`);
    setTimeout(connectToDatabase, DB_RETRY_DELAY_MS).unref();
  }
}

app.listen(PORT, () => {
  console.log(`Backend Server running on port ${PORT} 🚀`);
  connectToDatabase();
});
