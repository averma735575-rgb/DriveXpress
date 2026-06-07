const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());


// MongoDB Connection 
// (Abhi ke liye hum local database use kar rahe hain, baad me cloud string daal denge)
const MONGO_URI = "mongodb://localhost:27017/drivexpress"; 
app.get("/", (req, res) => {
    res.send("DriveXpress Backend Running 🚀");
});
mongoose.connect(MONGO_URI)
    .then(() => console.log("MongoDB Database se ab connection successful ho gaya! ✅"))
    .catch((err) => console.log("DB Connection Error: ", err));

// Routes Link karein
app.use('/api/auth', require('./routes/auth'));

const PORT = 5000;
app.listen(PORT, () => console.log(`Backend Server running on port ${PORT} 🚀`));