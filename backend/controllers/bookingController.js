const crypto = require('crypto');
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const Notification = require('../models/Notification');

const badRequest = (message) => Object.assign(new Error(message), { status: 400, expose: true });

const activeBookingQuery = () => ({
    $or: [
        { status: 'confirmed' },
        { status: 'pending', createdAt: { $gt: new Date(Date.now() - 15 * 60 * 1000) } }
    ]
});

const validateDates = (pickupAt, dropAt) => {
    const start = new Date(pickupAt);
    const end = new Date(dropAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw badRequest('Valid pickup and drop time are required.');
    if (start < new Date(Date.now() - 60000)) throw badRequest('Pickup time cannot be in the past.');
    return { start, end };
};

const calculatePrice = (pickupAt, dropAt, hourlyPrice, withDriver) => {
    const { start, end } = validateDates(pickupAt, dropAt);
    const hours = Math.ceil((end - start) / 3600000);
    if (!Number.isFinite(hours) || hours < 1) throw badRequest('Drop time must be after pickup time.');
    const rentalAmount = hours * hourlyPrice;
    const driverCharge = withDriver ? Math.ceil(hours / 24) * 300 : 0;
    return { hours, rentalAmount, driverCharge, totalAmount: rentalAmount + driverCharge };
};

exports.quote = async (req, res, next) => {
    try {
        const car = await Car.findById(req.body.carId);
        if (!car) return res.status(404).json({ message: 'Car not found.' });
        const { start, end } = validateDates(req.body.pickupAt, req.body.dropAt);
        const clash = await Booking.exists({ car: car._id, ...activeBookingQuery(), pickupAt: { $lt: end }, dropAt: { $gt: start } });
        if (clash) return res.status(409).json({ message: 'Car is already booked for this time slot.' });
        res.json(calculatePrice(req.body.pickupAt, req.body.dropAt, car.price, req.body.withDriver));
    } catch (err) {
        next(err);
    }
};

exports.createBooking = async (req, res, next) => {
    try {
        const car = await Car.findById(req.body.carId);
        if (!car) return res.status(404).json({ message: 'Car not found.' });
        const { start, end } = validateDates(req.body.pickupAt, req.body.dropAt);
        const clash = await Booking.exists({ car: car._id, ...activeBookingQuery(), pickupAt: { $lt: end }, dropAt: { $gt: start } });
        if (clash) return res.status(409).json({ message: 'This time slot is no longer available.' });
        const price = calculatePrice(req.body.pickupAt, req.body.dropAt, car.price, req.body.withDriver);
        const booking = await Booking.create({ user: req.user._id, car: car._id, pickupAt: req.body.pickupAt, dropAt: req.body.dropAt, pickupLocation: String(req.body.pickupLocation || '').trim().slice(0, 500), withDriver: req.body.withDriver, ...price });

        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
            booking.status = 'confirmed';
            booking.paymentStatus = 'pending';
            await booking.save();
            await Notification.create({ user: req.user._id, type: 'booking', title: 'Booking received', message: 'Your booking has been confirmed in demo mode.', metadata: { bookingId: booking._id } });
            return res.status(201).json({ booking, demoMode: true, message: 'Booking confirmed in demo mode. Add Razorpay keys for live payment.' });
        }

        const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
        const response = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: price.totalAmount * 100, currency: 'INR', receipt: booking._id.toString() })
        });
        const order = await response.json();
        if (!response.ok) {
            await booking.deleteOne();
            throw Object.assign(new Error('Could not create payment order.'), { status: 502, expose: true });
        }
        booking.razorpayOrderId = order.id;
        await booking.save();
        await Notification.create({ user: req.user._id, type: 'booking', title: 'Booking started', message: 'Your payment order is ready. Complete payment to confirm the booking.', metadata: { bookingId: booking._id } });
        res.status(201).json({ booking, order, keyId: process.env.RAZORPAY_KEY_ID });
    } catch (err) {
        next(err);
    }
};

exports.verifyPayment = async (req, res) => {
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '').update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expected !== razorpay_signature) return res.status(400).json({ message: 'Payment verification failed.' });
    const booking = await Booking.findOneAndUpdate({ _id: bookingId, user: req.user._id }, { paymentStatus: 'paid', status: 'confirmed', razorpayPaymentId: razorpay_payment_id }, { new: true });
    if (booking) await Notification.create({ user: req.user._id, type: 'payment', title: 'Payment confirmed', message: 'Your rental payment was confirmed.', metadata: { bookingId: booking._id } });
    res.json({ message: 'Payment verified. Booking confirmed!', booking });
};

exports.getBookings = async (req, res, next) => {
    try {
        const query = req.user.isAdmin ? {} : { user: req.user._id };
        res.json(await Booking.find(query).populate('car', 'name image category').populate('user', 'name email phone').sort({ createdAt: -1 }));
    } catch (err) {
        next(err);
    }
};
