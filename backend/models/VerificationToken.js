const mongoose = require('mongoose');

const VerificationTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  purpose: { type: String, required: true, enum: ['verify_email', 'verify_phone', 'change_email', 'change_phone', 'reset_password', 'recover_email'] },
  target: { type: String, required: true, trim: true, lowercase: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  verifiedAt: { type: Date, default: null },
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: false });

VerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
VerificationTokenSchema.index({ target: 1, purpose: 1, createdAt: -1 });
module.exports = mongoose.model('VerificationToken', VerificationTokenSchema);
