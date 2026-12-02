const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const UserSession = require('../models/UserSession');

exports.protect = async (req, res, next) => {
    try {
        if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured on the server.' });
        const token = req.headers.authorization?.replace('Bearer ', '');
        if (!token) return res.status(401).json({ message: 'Please login first.' });
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded.jti || !await UserSession.exists({ user: decoded.id, sessionId: decoded.jti, revokedAt: null, expiresAt: { $gt: new Date() } })) return res.status(401).json({ message: 'Session has expired or been signed out.' });
        req.authSessionId = decoded.jti;
        req.user = await User.findById(decoded.id).select('-password -twoFactorSecret -otp -otpExpire');
        if (!req.user) return res.status(401).json({ message: 'User not found.' });
        if (req.user.isActive === false) return res.status(403).json({ message: 'This account has been deactivated.' });
        if ((decoded.tokenVersion || 0) !== (req.user.tokenVersion || 0)) return res.status(401).json({ message: 'Session has been signed out.' });
        next();
    } catch {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ message: 'Database is unavailable. Please try again shortly.' });
        }
        res.status(401).json({ message: 'Session expired. Please login again.' });
    }
};

exports.adminOnly = (req, res, next) => {
    if (!req.user?.isAdmin) return res.status(403).json({ message: 'Admin access required.' });
    next();
};
