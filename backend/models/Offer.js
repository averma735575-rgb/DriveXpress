const mongoose = require('mongoose');

const OfferSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', trim: true, maxlength: 1000 },
  code: { type: String, default: '', trim: true, uppercase: true, maxlength: 40 },
  image: { type: String, default: '' },
  active: { type: Boolean, default: true },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Offer', OfferSchema);
