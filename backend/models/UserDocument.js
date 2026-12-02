const mongoose = require('mongoose');
const UserDocumentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true, enum: ['driving_licence', 'identity_proof', 'address_proof'] },
  storageKey: { type: String, required: true, unique: true },
  originalName: { type: String, required: true, maxlength: 160 },
  mimeType: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'application/pdf'] },
  size: { type: Number, required: true, max: 8 * 1024 * 1024 },
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  reviewNote: { type: String, default: '', maxlength: 500 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.model('UserDocument', UserDocumentSchema);
