const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    pickupAt: { type: Date, required: true },
    dropAt: { type: Date, required: true },
    pickupLocation: { type: String, default: '', maxlength: 500 },
    withDriver: { type: Boolean, default: false },
    hours: { type: Number, required: true },
    rentalAmount: { type: Number, required: true },
    driverCharge: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled'], default: 'pending' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', default: null },
    razorpayOrderId: String,
    razorpayPaymentId: String
}, { timestamps: true });

BookingSchema.index({ car: 1, pickupAt: 1, dropAt: 1 });

module.exports = mongoose.model('Booking', BookingSchema);
