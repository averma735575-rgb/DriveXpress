const mongoose = require('mongoose');

const AddressSchema = new mongoose.Schema({
    label: { type: String, enum: ['Home', 'Office', 'Other'], default: 'Home' },
    name: { type: String, trim: true, maxlength: 100, default: '' },
    phone: { type: String, trim: true, maxlength: 24, default: '' },
    line1: { type: String, trim: true, maxlength: 200, required: true },
    line2: { type: String, trim: true, maxlength: 200, default: '' },
    city: { type: String, trim: true, maxlength: 100, default: '' },
    state: { type: String, trim: true, maxlength: 100, default: '' },
    pinCode: { type: String, trim: true, maxlength: 12, default: '' },
    country: { type: String, trim: true, maxlength: 80, default: 'India' },
    isDefault: { type: Boolean, default: false },
});

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, required: true }, // Naya Field
    city: { type: String, required: true },  // Naya Field
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    isAdmin: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: '' },
    isVerified: { type: Boolean, default: false }, // Check karega OTP verify hua ya nahi
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    profilePicture: { type: String, default: '' },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['', 'Female', 'Male', 'Non-binary', 'Prefer not to say'], default: '' },
    address: { type: String, default: '', maxlength: 400 },
    state: { type: String, default: '', maxlength: 100 },
    pinCode: { type: String, default: '', maxlength: 12 },
    country: { type: String, default: 'India', maxlength: 80 },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Car' }],
    savedAddresses: [AddressSchema],
    notificationPreferences: { booking: { type: Boolean, default: true }, payments: { type: Boolean, default: true }, security: { type: Boolean, default: true }, promotions: { type: Boolean, default: false } },
    termsAcceptedAt: { type: Date, default: null },
    otp: { type: String }, // OTP save karne ke liye
    otpExpire: { type: Date }, // OTP ki expiry time
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
