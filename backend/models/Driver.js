const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 24 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  licenseNumber: { type: String, trim: true, maxlength: 80 },
  available: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Driver', DriverSchema);
