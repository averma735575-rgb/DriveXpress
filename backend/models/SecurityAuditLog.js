const mongoose = require('mongoose');
const SecurityAuditLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  action: { type: String, required: true, maxlength: 100 },
  ip: { type: String, default: '', maxlength: 80 },
  userAgent: { type: String, default: '', maxlength: 300 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
module.exports = mongoose.model('SecurityAuditLog', SecurityAuditLogSchema);
