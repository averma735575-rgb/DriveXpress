const mongoose = require('mongoose');
const SupportRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, enum: ['general', 'account_deletion'], default: 'general' },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
  adminReply: { type: String, default: '', maxlength: 5000 },
}, { timestamps: true });
module.exports = mongoose.model('SupportRequest', SupportRequestSchema);
