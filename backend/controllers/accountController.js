const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const User = require('../models/User');
const Car = require('../models/Car');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const SupportRequest = require('../models/SupportRequest');
const UserDocument = require('../models/UserDocument');
const SecurityAuditLog = require('../models/SecurityAuditLog');
const UserSession = require('../models/UserSession');
const { issueOtp, consumeOtp, sendSecurityEmail } = require('../services/verification');

function encryptSecret(secret) {
  const key = crypto.createHash('sha256').update(process.env.JWT_SECRET).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}.${cipher.getAuthTag().toString('hex')}.${encrypted.toString('hex')}`;
}
function decryptSecret(envelope) {
  const [ivHex, tagHex, dataHex] = envelope.split('.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', crypto.createHash('sha256').update(process.env.JWT_SECRET).digest(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}
function newTotpSecret() { return crypto.randomBytes(20).toString('hex').toUpperCase(); }
function base32(buffer) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
  for (const byte of buffer) bits += byte.toString(2).padStart(8, '0');
  let output = '';
  for (let i = 0; i < bits.length; i += 5) output += alphabet[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return output;
}
function validTotp(secret, code) {
  if (!/^\d{6}$/.test(String(code || ''))) return false;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
  for (const char of secret) bits += alphabet.indexOf(char).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Math.floor(Date.now() / 30000);
  for (let drift = -1; drift <= 1; drift++) {
    const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter + drift));
    const digest = crypto.createHmac('sha1', key).update(msg).digest(); const offset = digest[digest.length - 1] & 15;
    if (String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0') === String(code)) return true;
  }
  return false;
}

function audit(req, action, metadata = {}) {
  return SecurityAuditLog.create({ user: req.user?._id, action, ip: req.ip, userAgent: req.get('user-agent')?.slice(0, 300), metadata });
}
function publicUser(user) {
  const data = user.toObject();
  delete data.password; delete data.otp; delete data.otpExpire; delete data.tokenVersion;
  return data;
}

exports.profile = async (req, res) => {
  const [user, documents] = await Promise.all([
    User.findById(req.user._id).select('-password -otp -otpExpire -tokenVersion -twoFactorSecret').lean(),
    UserDocument.find({ user: req.user._id }).select('type status').sort({ createdAt: -1 }).lean(),
  ]);
  const latest = Object.fromEntries(['driving_licence','identity_proof','address_proof'].map((type) => [type, documents.find((item) => item.type === type)?.status || 'not_uploaded']));
  res.json({ ...user, documentStatuses: latest });
};

exports.updateProfile = async (req, res) => {
  const allowed = ['name', 'dateOfBirth', 'gender', 'address', 'city', 'state', 'pinCode', 'country', 'profilePicture'];
  const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
  if (typeof changes.name === 'string' && !changes.name.trim()) return res.status(400).json({ message: 'Full name is required.' });
  if (changes.profilePicture && !/^https?:\/\//i.test(changes.profilePicture)) return res.status(400).json({ message: 'Profile photo must use a valid HTTPS or HTTP URL.' });
  try {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { new: true, runValidators: true }).select('-password -otp -otpExpire -tokenVersion -twoFactorSecret');
    await audit(req, 'profile_updated');
    res.json(user);
  } catch { res.status(400).json({ message: 'Unable to update your profile.' }); }
};

exports.uploadProfilePhoto = async (req, res) => {
  const { mimeType, data } = req.body || {};
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return res.status(400).json({ message: 'Upload a JPG, PNG, or WebP photo.' });
  const buffer = Buffer.from(data, 'base64');
  if (!buffer.length || buffer.length > 3 * 1024 * 1024) return res.status(400).json({ message: 'Profile photo must be 3 MB or smaller.' });
  const valid = mimeType === 'image/jpeg' ? buffer[0] === 0xff && buffer[1] === 0xd8 : mimeType === 'image/png' ? buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) return res.status(400).json({ message: 'Image contents do not match the selected type.' });
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mimeType];
  const filename = `${req.user._id}-${crypto.randomUUID()}.${extension}`;
  const directory = path.join(__dirname, '..', 'uploads', 'profiles');
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, filename), buffer, { flag: 'wx' });
  const origin = process.env.PUBLIC_API_ORIGIN || `${req.protocol}://${req.get('host')}`;
  const profilePicture = `${origin}/uploads/profiles/${filename}`;
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { profilePicture } }, { new: true }).select('-password -otp -otpExpire -tokenVersion -twoFactorSecret');
  res.json(user);
};

exports.sendPhoneCode = async (req, res) => {
  const phone = String(req.body.phone || '').trim();
  if (!/^\+?[1-9]\d{7,14}$/.test(phone.replace(/[\s()-]/g, ''))) return res.status(400).json({ message: 'Enter a valid mobile number with country code.' });
  const purpose = req.body.purpose === 'change_phone' ? 'change_phone' : 'verify_phone';
  if (purpose === 'change_phone') {
    const user = await User.findById(req.user._id);
    if (!req.body.currentPassword || !await bcrypt.compare(req.body.currentPassword, user.password)) return res.status(403).json({ message: 'Confirm your current password before changing your number.' });
  }
  try { await issueOtp({ user: req.user._id, target: phone.replace(/[\s()-]/g, ''), purpose, channel: 'sms' }); res.json({ message: 'If SMS delivery is configured, a verification code is on its way.' }); }
  catch (error) { res.status(error.message.includes('unavailable') ? 503 : 429).json({ message: error.message }); }
};

exports.verifyPhone = async (req, res) => {
  const phone = String(req.body.phone || '').replace(/[\s()-]/g, '');
  const purpose = req.body.purpose === 'change_phone' ? 'change_phone' : 'verify_phone';
  const verified = await consumeOtp({ user: req.user._id, target: phone, purpose, otp: req.body.otp });
  if (!verified) return res.status(400).json({ message: 'The code is invalid or expired.' });
  const update = { phone, phoneVerified: true };
  const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true }).select('-password -otp -otpExpire -tokenVersion -twoFactorSecret');
  await audit(req, 'phone_verified_or_changed');
  res.json(user);
};

exports.sendEmailCode = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  const purpose = req.body.purpose === 'change_email' ? 'change_email' : 'verify_email';
  if (purpose === 'change_email') {
    const user = await User.findById(req.user._id);
    if (!req.body.currentPassword || !await bcrypt.compare(req.body.currentPassword, user.password)) return res.status(403).json({ message: 'Confirm your current password before changing your email.' });
    if (await User.exists({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'That email address is already in use.' });
  }
  try { await issueOtp({ user: req.user._id, target: email, purpose, channel: 'email' }); res.json({ message: 'If email delivery is configured, a verification code is on its way.' }); }
  catch (error) { res.status(error.message.includes('unavailable') ? 503 : 429).json({ message: error.message }); }
};

exports.verifyEmail = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const purpose = req.body.purpose === 'change_email' ? 'change_email' : 'verify_email';
  const verified = await consumeOtp({ user: req.user._id, target: email, purpose, otp: req.body.otp });
  if (!verified) return res.status(400).json({ message: 'The code is invalid or expired.' });
  if (await User.exists({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'That email address is already in use.' });
  const previousEmail = req.user.email;
  const update = purpose === 'change_email' ? { email, emailVerified: true } : { emailVerified: true, isVerified: true };
  const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true }).select('-password -otp -otpExpire -tokenVersion -twoFactorSecret');
  if (purpose === 'change_email') {
    try { await sendSecurityEmail(previousEmail, 'The email address on your DriveXpress account was changed. If you did not request this change, contact support immediately.'); } catch (error) { console.error('Could not send email-change security notice:', error.message); }
    await Notification.create({ user: req.user._id, type: 'security', title: 'Email address changed', message: 'Your registered email address was changed.', metadata: {} });
  }
  await audit(req, 'email_verified_or_changed', { email });
  res.json(user);
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  if (!currentPassword || typeof newPassword !== 'string' || newPassword.length < 10 || newPassword.length > 128 || newPassword !== confirmPassword) return res.status(400).json({ message: 'Use a matching password of at least 10 characters.' });
  const user = await User.findById(req.user._id);
  if (!await bcrypt.compare(currentPassword, user.password)) return res.status(400).json({ message: 'Current password is incorrect.' });
  user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(12));
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await UserSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await audit(req, 'password_changed');
  res.json({ message: 'Password changed. Sign in again on your devices.' });
};

exports.logoutAll = async (req, res) => {
  await Promise.all([User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } }), UserSession.updateMany({ user: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } })]);
  await audit(req, 'all_sessions_revoked');
  res.json({ message: 'All sessions have been signed out.' });
};

exports.listSessions = async (req, res) => {
  res.json(await UserSession.find({ user: req.user._id, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).select('sessionId ip userAgent createdAt lastSeenAt').lean());
};
exports.revokeSession = async (req, res) => {
  const session = await UserSession.findOneAndUpdate({ _id: req.params.id, user: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  if (!session) return res.status(404).json({ message: 'Active session not found.' });
  await audit(req, 'session_revoked', { sessionId: session.sessionId });
  res.json({ message: 'Session signed out.' });
};

exports.deactivateAccount = async (req, res) => {
  if (String(req.body.confirmEmail || '').trim().toLowerCase() !== req.user.email) return res.status(400).json({ message: 'Confirm your registered email to deactivate this account.' });
  await User.updateOne({ _id: req.user._id }, { $set: { isActive: false }, $inc: { tokenVersion: 1 } });
  await audit(req, 'account_deactivated');
  res.json({ message: 'Account deactivated.' });
};

exports.listBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('car', 'name category image').lean();
  res.json(bookings);
};

exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (!['pending', 'confirmed'].includes(booking.status)) return res.status(409).json({ message: 'This booking can no longer be cancelled.' });
  booking.status = 'cancelled';
  await booking.save();
  await Notification.create({ user: req.user._id, type: 'booking', title: 'Booking cancelled', message: 'Your booking cancellation was recorded.', metadata: { bookingId: booking._id } });
  res.json(booking);
};

exports.listWishlist = async (req, res) => {
  const user = await User.findById(req.user._id).populate('wishlist').select('wishlist');
  res.json(user?.wishlist || []);
};
exports.addWishlist = async (req, res) => {
  if (!await Car.exists({ _id: req.params.carId })) return res.status(404).json({ message: 'Car not found.' });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.carId } });
  res.status(204).end();
};
exports.removeWishlist = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.carId } });
  res.status(204).end();
};

exports.listAddresses = async (req, res) => { const user = await User.findById(req.user._id).select('savedAddresses'); res.json(user.savedAddresses); };
exports.saveAddress = async (req, res) => {
  const { label = 'Home', name = '', phone = '', line1, line2 = '', city = '', state = '', pinCode = '', country = 'India', isDefault = false } = req.body || {};
  if (!line1 || !['Home', 'Office', 'Other'].includes(label)) return res.status(400).json({ message: 'Address line and a valid address type are required.' });
  const user = await User.findById(req.user._id);
  if (isDefault) user.savedAddresses.forEach((item) => { item.isDefault = false; });
  if (req.params.id) {
    const address = user.savedAddresses.id(req.params.id);
    if (!address) return res.status(404).json({ message: 'Saved address not found.' });
    Object.assign(address, { label, name, phone, line1, line2, city, state, pinCode, country, isDefault });
  } else user.savedAddresses.push({ label, name, phone, line1, line2, city, state, pinCode, country, isDefault: isDefault || user.savedAddresses.length === 0 });
  await user.save();
  res.json(user.savedAddresses);
};
exports.deleteAddress = async (req, res) => {
  const user = await User.findById(req.user._id);
  user.savedAddresses.pull({ _id: req.params.id });
  await user.save();
  res.json(user.savedAddresses);
};

exports.listNotifications = async (req, res) => res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean());
exports.markNotification = async (req, res) => {
  const filter = { user: req.user._id };
  if (req.params.id !== 'all') filter._id = req.params.id;
  await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  res.json({ message: 'Notifications marked as read.' });
};
exports.preferences = async (req, res) => {
  const allowed = ['booking', 'payments', 'security', 'promotions'];
  const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([key, value]) => allowed.includes(key) && typeof value === 'boolean').map(([key, value]) => [`notificationPreferences.${key}`, value]));
  if (!Object.keys(changes).length) return res.status(400).json({ message: 'No valid preferences supplied.' });
  const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { new: true }).select('notificationPreferences');
  res.json(user.notificationPreferences);
};

exports.listSupport = async (req, res) => res.json(await SupportRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).lean());
exports.createSupport = async (req, res) => {
  const { subject, message } = req.body || {};
  if (!subject?.trim() || !message?.trim()) return res.status(400).json({ message: 'Subject and message are required.' });
  const request = await SupportRequest.create({ user: req.user._id, subject: subject.trim(), message: message.trim() });
  res.status(201).json(request);
};

exports.listDocuments = async (req, res) => res.json(await UserDocument.find({ user: req.user._id }).select('-storageKey').sort({ createdAt: -1 }).lean());
exports.uploadDocument = async (req, res) => {
  const { type, mimeType, data, originalName } = req.body || {};
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
  if (!['driving_licence', 'identity_proof', 'address_proof'].includes(type) || !extensions[mimeType] || typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return res.status(400).json({ message: 'Choose a supported document and file.' });
  const buffer = Buffer.from(data, 'base64');
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) return res.status(400).json({ message: 'Document must be 8 MB or smaller.' });
  const valid = mimeType === 'image/jpeg' ? buffer[0] === 0xff && buffer[1] === 0xd8 : mimeType === 'image/png' ? buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : buffer.subarray(0, 5).toString() === '%PDF-';
  if (!valid) return res.status(400).json({ message: 'File contents do not match the selected format.' });
  const storageKey = crypto.randomUUID();
  const directory = path.join(__dirname, '..', 'private-documents');
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, storageKey), buffer, { flag: 'wx', mode: 0o600 });
  const doc = await UserDocument.create({ user: req.user._id, type, storageKey, originalName: String(originalName || 'document').replace(/[\\/]/g, '').slice(0, 160), mimeType, size: buffer.length });
  res.status(201).json({ _id: doc._id, type: doc.type, originalName: doc.originalName, status: doc.status, createdAt: doc.createdAt });
};
exports.downloadDocument = async (req, res) => {
  const query = { _id: req.params.id };
  if (!req.user.isAdmin) query.user = req.user._id;
  const doc = await UserDocument.findOne(query);
  if (!doc) return res.status(404).json({ message: 'Document not found.' });
  res.type(doc.mimeType).set('Content-Disposition', `attachment; filename="${doc.originalName.replace(/[\r\n"]/g, '')}"`).sendFile(path.join(__dirname, '..', 'private-documents', doc.storageKey));
};

exports.requestPasswordReset = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email, isActive: true });
  if (user) try { await issueOtp({ user: user._id, target: email, purpose: 'reset_password', channel: 'email' }); } catch (error) { console.error('Password recovery delivery failed:', error.message); }
  res.status(202).json({ message: 'If the account is eligible and email delivery is configured, a reset code will arrive.' });
};

exports.securityActivity = async (req, res) => {
  res.json(await SecurityAuditLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).select('action ip userAgent createdAt').lean());
};
exports.resetPassword = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { newPassword, confirmPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 10 || newPassword !== confirmPassword) return res.status(400).json({ message: 'Use matching passwords of at least 10 characters.' });
  const verified = await consumeOtp({ target: email, purpose: 'reset_password', otp: req.body.otp });
  if (!verified) return res.status(400).json({ message: 'The reset code is invalid or expired.' });
  const user = await User.findOne({ _id: verified.user, email });
  user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(12));
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await UserSession.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await SecurityAuditLog.create({ user: user._id, action: 'password_reset' });
  res.json({ message: 'Password reset. Sign in with the new password.' });
};
exports.requestEmailRecovery = async (req, res) => {
  const phone = String(req.body.phone || '').replace(/[\s()-]/g, '');
  const user = await User.findOne({ phone, phoneVerified: true, isActive: true });
  if (user) try { await issueOtp({ user: user._id, target: phone, purpose: 'recover_email', channel: 'sms' }); } catch (error) { console.error('Email recovery delivery failed:', error.message); }
  res.status(202).json({ message: 'If a verified account matches, a recovery code will arrive.' });
};
exports.recoverEmail = async (req, res) => {
  const phone = String(req.body.phone || '').replace(/[\s()-]/g, '');
  const token = await consumeOtp({ target: phone, purpose: 'recover_email', otp: req.body.otp });
  if (!token) return res.status(400).json({ message: 'The recovery code is invalid or expired.' });
  const user = await User.findOne({ _id: token.user, phone, phoneVerified: true }).select('email');
  if (!user) return res.status(400).json({ message: 'The recovery request could not be completed.' });
  const [local, domain] = user.email.split('@');
  res.json({ email: `${local.slice(0, 1)}${'*'.repeat(Math.max(2, local.length - 1))}@${domain}` });
};

exports.adminReviewDocuments = async (req, res) => {
  const { status, reviewNote = '' } = req.body || {};
  if (!['verified', 'rejected'].includes(status)) return res.status(400).json({ message: 'Choose verified or rejected.' });
  const doc = await UserDocument.findByIdAndUpdate(req.params.id, { $set: { status, reviewNote: String(reviewNote).slice(0, 500), reviewedBy: req.user._id, reviewedAt: new Date() } }, { new: true }).select('-storageKey');
  if (!doc) return res.status(404).json({ message: 'Document not found.' });
  await Notification.create({ user: doc.user, type: 'document', title: 'Document review complete', message: status === 'verified' ? 'Your rental document was verified.' : 'Your rental document needs attention. Review the note and upload a replacement.', metadata: { documentId: doc._id } });
  res.json(doc);
};
exports.adminListDocuments = async (req, res) => res.json(await UserDocument.find({ user: req.params.id }).select('-storageKey').sort({ createdAt: -1 }).lean());

exports.startTwoFactor = async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Administrator access required.' });
  const secret = base32(crypto.randomBytes(20));
  await User.findByIdAndUpdate(req.user._id, { $set: { twoFactorSecret: encryptSecret(secret), twoFactorEnabled: false } });
  await audit(req, 'admin_2fa_setup_started');
  const label = encodeURIComponent(`DriveXpress Admin:${req.user.email}`);
  res.json({ secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=DriveXpress&algorithm=SHA1&digits=6&period=30` });
};
exports.confirmTwoFactor = async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Administrator access required.' });
  const user = await User.findById(req.user._id);
  if (!user.twoFactorSecret || !validTotp(decryptSecret(user.twoFactorSecret), req.body.code)) return res.status(400).json({ message: 'Enter a valid code from your authenticator app.' });
  user.twoFactorEnabled = true;
  await user.save();
  await audit(req, 'admin_2fa_enabled');
  res.json({ enabled: true });
};
exports.disableTwoFactor = async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Administrator access required.' });
  const user = await User.findById(req.user._id);
  if (!await bcrypt.compare(req.body.currentPassword || '', user.password) || !user.twoFactorEnabled || !validTotp(decryptSecret(user.twoFactorSecret), req.body.code)) return res.status(403).json({ message: 'Confirm your password and current authenticator code.' });
  user.twoFactorEnabled = false; user.twoFactorSecret = '';
  await user.save();
  await audit(req, 'admin_2fa_disabled');
  res.json({ enabled: false });
};
exports.requestAccountDeletion = async (req, res) => {
  if (String(req.body.confirmEmail || '').trim().toLowerCase() !== req.user.email) return res.status(400).json({ message: 'Enter your registered email to confirm this request.' });
  await SupportRequest.create({ user: req.user._id, category: 'account_deletion', subject: 'Account deletion request', message: 'Customer requested account deletion. Verify identity and retention requirements before processing.' });
  await audit(req, 'account_deletion_requested');
  res.status(202).json({ message: 'Your deletion request has been submitted for identity and data-retention review.' });
};

