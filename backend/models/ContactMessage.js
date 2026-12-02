const mongoose = require('mongoose');

const ContactMessageSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, required: true, trim: true, maxlength: 24 },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  readAt: { type: Date, default: null },
  replyDraft: { type: String, default: '', maxlength: 5000 },
}, { timestamps: true });

module.exports = mongoose.model('ContactMessage', ContactMessageSchema);
