const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const ContactMessage = require('../models/ContactMessage');
const Driver = require('../models/Driver');
const Offer = require('../models/Offer');
const SiteSettings = require('../models/SiteSettings');
const User = require('../models/User');
const SupportRequest = require('../models/SupportRequest');
const Notification = require('../models/Notification');

exports.overview = async (req, res) => {
  try {
    const period = ['daily', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'weekly';
    const now = new Date();
    let bucketStarts;
    if (period === 'daily') {
      const currentHour = new Date(now); currentHour.setUTCMinutes(0, 0, 0);
      bucketStarts = Array.from({ length: 24 }, (_, index) => new Date(currentHour.getTime() - (23 - index) * 3600000));
    } else if (period === 'monthly') {
      const currentMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      bucketStarts = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() - (5 - index), 1)));
    } else {
      const today = new Date(now); today.setUTCHours(0, 0, 0, 0);
      bucketStarts = Array.from({ length: 7 }, (_, index) => new Date(today.getTime() - (6 - index) * 86400000));
    }
    const [totalCars, availableCars, totalBookings, activeBookings, pendingBookings, cancelledBookings, totalCustomers, revenue, recentBookings, bookingRows] = await Promise.all([
      Car.countDocuments(),
      Car.countDocuments({ available: true }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'cancelled' }),
      User.countDocuments({ isAdmin: { $ne: true } }),
      Booking.aggregate([{ $match: { paymentStatus: 'paid' } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Booking.find().sort({ createdAt: -1 }).limit(8).populate('user', 'name email').populate('car', 'name category'),
      Booking.find({ createdAt: { $gte: bucketStarts[0] } }).select('createdAt status totalAmount paymentStatus'),
    ]);
    const days = bucketStarts.map((start, index) => {
      const end = bucketStarts[index + 1] || (period === 'monthly'
        ? new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
        : new Date(start.getTime() + (period === 'daily' ? 3600000 : 86400000)));
      const matches = bookingRows.filter((booking) => booking.createdAt >= start && booking.createdAt < end);
      return {
        date: start.toISOString(),
        label: period === 'daily' ? start.toLocaleTimeString('en', { hour: 'numeric', timeZone: 'UTC' }) : period === 'monthly' ? start.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' }) : start.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }),
        bookings: matches.length,
        revenue: matches.filter((booking) => booking.paymentStatus === 'paid').reduce((sum, booking) => sum + booking.totalAmount, 0),
      };
    });
    const statusCounts = await Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const messageCount = await ContactMessage.countDocuments({ readAt: null });
    res.json({
      stats: { totalCars, availableCars, totalBookings, activeBookings, totalCustomers, totalRevenue: revenue[0]?.total || 0, pendingBookings, cancelledBookings },
      statusCounts: statusCounts.reduce((all, item) => ({ ...all, [item._id]: item.count }), {}),
      days, period, unreadMessages: messageCount, recentBookings,
    });
  } catch (error) { res.status(500).json({ message: 'Unable to load dashboard data.' }); }
};

exports.listBookings = async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 }).populate('user', 'name email phone city isActive').populate('car', 'name category image').populate('driver', 'name phone');
    res.json(bookings);
  } catch (error) { res.status(500).json({ message: 'Unable to load bookings.' }); }
};

exports.updateBooking = async (req, res) => {
  const { status, paymentStatus } = req.body || {};
  const update = {};
  if (status !== undefined) {
    if (!['pending', 'confirmed', 'rejected', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Invalid booking status.' });
    update.status = status;
  }
  if (paymentStatus !== undefined) {
    if (!['pending', 'paid', 'failed'].includes(paymentStatus)) return res.status(400).json({ message: 'Invalid payment status.' });
    update.paymentStatus = paymentStatus;
  }
  if (!Object.keys(update).length) return res.status(400).json({ message: 'No booking changes supplied.' });
  try {
    const booking = await Booking.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true }).populate('user', 'name email phone').populate('car', 'name category').populate('driver', 'name phone');
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json(booking);
  } catch (error) { res.status(400).json({ message: 'Unable to update booking.' }); }
};

exports.listCustomers = async (req, res) => {
  try {
    const [customers, counts] = await Promise.all([
      User.find({ isAdmin: { $ne: true } }).select('name email phone city isActive date emailVerified phoneVerified profilePicture').sort({ date: -1 }),
      Booking.aggregate([
        { $group: {
          _id: '$user',
          count: { $sum: 1 },
          spent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] } },
        } },
      ]),
    ]);
    const countByUser = new Map(counts.map((item) => [String(item._id), item]));
    res.json(customers.map((customer) => ({ ...customer.toObject(), bookings: countByUser.get(String(customer._id))?.count || 0, paidTotal: countByUser.get(String(customer._id))?.spent || 0 })));
  } catch (error) { res.status(500).json({ message: 'Unable to load customers.' }); }
};

exports.setCustomerActive = async (req, res) => {
  try {
    const { active } = req.body || {};
    if (typeof active !== 'boolean') return res.status(400).json({ message: 'Active must be true or false.' });
    const customer = await User.findOneAndUpdate({ _id: req.params.id, isAdmin: { $ne: true } }, { $set: { isActive: active } }, { new: true }).select('name email isActive');
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    res.json(customer);
  } catch (error) { res.status(400).json({ message: 'Unable to update customer.' }); }
};

exports.customerBookings = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid customer ID.' });
    res.json(await Booking.find({ user: req.params.id }).sort({ createdAt: -1 }).populate('car', 'name category image'));
  } catch (error) { res.status(500).json({ message: 'Unable to load customer bookings.' }); }
};

exports.listSupportRequests = async (req, res) => {
  try { res.json(await SupportRequest.find().sort({ createdAt: -1 }).populate('user', 'name email phone').lean()); }
  catch { res.status(500).json({ message: 'Unable to load support requests.' }); }
};
exports.updateSupportRequest = async (req, res) => {
  const { status, adminReply } = req.body || {};
  const changes = {};
  if (status !== undefined) {
    if (!['open', 'in_progress', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid support status.' });
    changes.status = status;
  }
  if (typeof adminReply === 'string') changes.adminReply = adminReply.slice(0, 5000);
  if (!Object.keys(changes).length) return res.status(400).json({ message: 'No support changes supplied.' });
  try {
    const request = await SupportRequest.findByIdAndUpdate(req.params.id, { $set: changes }, { new: true }).populate('user', 'name email');
    if (!request) return res.status(404).json({ message: 'Support request not found.' });
    if (request.user?._id && typeof adminReply === 'string') await Notification.create({ user: request.user._id, type: 'support', title: 'Support response updated', message: 'An administrator replied to your support request.', metadata: { supportRequestId: request._id } });
    res.json(request);
  } catch { res.status(400).json({ message: 'Unable to update support request.' }); }
};

exports.listMessages = async (req, res) => {
  try { res.json(await ContactMessage.find().sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Unable to load contact messages.' }); }
};

exports.updateMessage = async (req, res) => {
  const update = {};
  if (typeof req.body?.read === 'boolean') update.readAt = req.body.read ? new Date() : null;
  if (typeof req.body?.replyDraft === 'string') update.replyDraft = req.body.replyDraft.trim().slice(0, 5000);
  if (!Object.keys(update).length) return res.status(400).json({ message: 'No message changes supplied.' });
  try {
    const message = await ContactMessage.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!message) return res.status(404).json({ message: 'Contact message not found.' });
    res.json(message);
  } catch (error) { res.status(400).json({ message: 'Unable to update contact message.' }); }
};

exports.deleteMessage = async (req, res) => {
  try {
    const message = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!message) return res.status(404).json({ message: 'Contact message not found.' });
    res.json({ message: 'Contact message deleted.' });
  } catch (error) { res.status(400).json({ message: 'Unable to delete contact message.' }); }
};

exports.listDrivers = async (req, res) => {
  try { res.json(await Driver.find().sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Unable to load drivers.' }); }
};

exports.saveDriver = async (req, res) => {
  const { name, phone, email = '', licenseNumber = '', available = true } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof phone !== 'string' || !phone.trim()) return res.status(400).json({ message: 'Driver name and phone are required.' });
  try {
    const data = { name: name.trim(), phone: phone.trim(), email: String(email).trim(), licenseNumber: String(licenseNumber).trim(), available: Boolean(available) };
    const driver = req.params.id
      ? await Driver.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true })
      : await Driver.create(data);
    if (!driver) return res.status(404).json({ message: 'Driver not found.' });
    res.status(req.params.id ? 200 : 201).json(driver);
  } catch (error) { res.status(400).json({ message: 'Unable to save driver.' }); }
};

exports.deleteDriver = async (req, res) => {
  try {
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (!driver) return res.status(404).json({ message: 'Driver not found.' });
    res.json({ message: 'Driver deleted.' });
  } catch (error) { res.status(400).json({ message: 'Unable to delete driver.' }); }
};

exports.listOffers = async (req, res) => {
  try { res.json(await Offer.find().sort({ createdAt: -1 })); }
  catch (error) { res.status(500).json({ message: 'Unable to load offers.' }); }
};

exports.listPublicOffers = async (req, res) => {
  try {
    const now = new Date();
    res.json(await Offer.find({ active: true, $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] }] }).sort({ createdAt: -1 }).lean());
  } catch (error) { res.status(500).json({ message: 'Unable to load current offers.' }); }
};

exports.saveOffer = async (req, res) => {
  const { title, description = '', code = '', image = '', active = true, startsAt = null, endsAt = null } = req.body || {};
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ message: 'Offer title is required.' });
  try {
    const data = { title: title.trim(), description, code, image, active: Boolean(active), startsAt: startsAt || null, endsAt: endsAt || null };
    const offer = req.params.id
      ? await Offer.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true })
      : await Offer.create(data);
    if (!offer) return res.status(404).json({ message: 'Offer not found.' });
    res.status(req.params.id ? 200 : 201).json(offer);
  } catch (error) { res.status(400).json({ message: 'Unable to save offer.' }); }
};

exports.deleteOffer = async (req, res) => {
  try {
    const offer = await Offer.findByIdAndDelete(req.params.id);
    if (!offer) return res.status(404).json({ message: 'Offer not found.' });
    res.json({ message: 'Offer deleted.' });
  } catch (error) { res.status(400).json({ message: 'Unable to delete offer.' }); }
};

exports.getSettings = async (req, res) => {
  try { res.json(await SiteSettings.findOne({ key: 'main' }).lean() || {}); }
  catch (error) { res.status(500).json({ message: 'Unable to load site settings.' }); }
};

exports.saveSettings = async (req, res) => {
  const allowed = ['aboutHeading', 'aboutBody', 'mission', 'vision', 'contactWhatsApp', 'contactPhone', 'contactEmail', 'officeAddress', 'officeMapsUrl', 'logoUrl', 'homepageBanner', 'footerDescription'];
  const changes = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) return res.status(400).json({ message: 'No supported content changes supplied.' });
  try {
    const settings = await SiteSettings.findOneAndUpdate({ key: 'main' }, { $set: changes, $setOnInsert: { key: 'main' } }, { new: true, upsert: true, runValidators: true });
    res.json(settings);
  } catch (error) { res.status(400).json({ message: 'Unable to save site settings.' }); }
};
