const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SecurityAuditLog = require('../models/SecurityAuditLog');
const UserSession = require('../models/UserSession');
const crypto = require('crypto');
const { issueOtp, consumeOtp } = require('../services/verification');
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

function decodeSecret(value) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = '';
    for (const char of value.replace(/=+$/g, '').toUpperCase()) {
        const index = alphabet.indexOf(char);
        if (index < 0) throw new Error('Invalid TOTP secret');
        bits += index.toString(2).padStart(5, '0');
    }
    const bytes = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
    return Buffer.from(bytes);
}
function validTotp(secret, code) {
    if (!/^\d{6}$/.test(String(code || ''))) return false;
    const counter = Math.floor(Date.now() / 30000);
    for (let drift = -1; drift <= 1; drift++) {
        const message = Buffer.alloc(8); message.writeBigUInt64BE(BigInt(counter + drift));
        const digest = crypto.createHmac('sha1', decodeSecret(secret)).update(message).digest();
        const offset = digest[digest.length - 1] & 15;
        const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 1000000;
        if (String(value).padStart(6, '0') === String(code)) return true;
    }
    return false;
}
function decryptTotpSecret(envelope) {
    const [iv, tag, data] = envelope.split('.');
    const decipher = crypto.createDecipheriv('aes-256-gcm', crypto.createHash('sha256').update(process.env.JWT_SECRET).digest(), Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(data, 'hex')), decipher.final()]).toString('utf8');
}

// REGISTER LOGIC
exports.registerUser = async (req, res, next) => {
    // Yahan humne phone aur city ko add kar diya hai
    const { name, phone, city, email, password } = req.body;
    try {
        const { termsAccepted } = req.body;
        if (!name || !phone || !city || !email || !password) return res.status(400).json({ message: 'Complete all required fields.' });
        if (!termsAccepted) return res.status(400).json({ message: 'Accept the Terms & Conditions to create an account.' });
        if (password.length < 10 || password.length > 128) return res.status(400).json({ message: 'Password must be between 10 and 128 characters.' });
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim().replace(/[\s()-]/g, '');
        let user = await User.findOne({ email: normalizedEmail });
        if (user || await User.exists({ phone: normalizedPhone })) return res.status(400).json({ message: 'Unable to create this account. Check your details or sign in.' });
        // Naya user banate waqt saari details save hongi
        user = new User({ name: name.trim(), phone: normalizedPhone, city: city.trim(), email: normalizedEmail, password, emailVerified: false, isVerified: false, phoneVerified: false, termsAcceptedAt: new Date() });
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        await user.save();
        res.status(201).json({ message: 'Registration successful. You can now sign in.' });
    } catch (err) {
        next(err);
    }
};

// LOGIN LOGIC
exports.loginUser = async (req, res, next) => {
    const { email, password } = req.body;
    try {
        if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) return res.status(400).json({ message: INVALID_CREDENTIALS_MESSAGE });

        if (user.isActive === false) return res.status(403).json({ message: 'This account has been deactivated.' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: INVALID_CREDENTIALS_MESSAGE });
        if (user.isAdmin && user.twoFactorEnabled) {
            let secret = '';
            try { secret = decryptTotpSecret(user.twoFactorSecret); } catch { return res.status(503).json({ message: 'Administrator two-factor configuration needs recovery.' }); }
            if (!validTotp(secret, req.body.twoFactorCode)) return res.status(401).json({ message: 'Enter the current authenticator code.', twoFactorRequired: true });
        }

        // Login hone par hum user ka naam aur email token ke sath bhej rahe hain
        if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured on the server.' });
        const rememberMe = req.body.rememberMe === true;
        const sessionSeconds = rememberMe ? 30 * 24 * 60 * 60 : 60 * 60;
        const sessionId = crypto.randomUUID();
        const token = jwt.sign({ id: user._id, tokenVersion: user.tokenVersion || 0, jti: sessionId }, process.env.JWT_SECRET, { expiresIn: sessionSeconds });
        const expiresAt = new Date(Date.now() + sessionSeconds * 1000);
        await UserSession.create({ user: user._id, sessionId, ip: req.ip, userAgent: req.get('user-agent')?.slice(0, 300), expiresAt });
        await SecurityAuditLog.create({ user: user._id, action: 'login', ip: req.ip, userAgent: req.get('user-agent')?.slice(0, 300) });
        res.json({ token, user: { name: user.name, email: user.email, isAdmin: user.isAdmin, profilePicture: user.profilePicture }, message: "Login successful!" });
    } catch (err) {
        next(err);
    }
};

exports.sendRegistrationCode = async (req, res) => {
    const channel = req.params.channel === 'email' ? 'email' : req.params.channel === 'phone' ? 'sms' : null;
    const target = String(channel === 'email' ? req.body.email || '' : req.body.phone || '').trim();
    if (!channel || !target) return res.status(400).json({ message: 'Enter the email address or phone number.' });
    const normalized = channel === 'email' ? target.toLowerCase() : target.replace(/[\s()-]/g, '');
    if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (channel === 'sms' && !/^\+?[1-9]\d{7,14}$/.test(normalized)) return res.status(400).json({ message: 'Enter a valid mobile number with country code.' });
    try {
        const alreadyUsed = channel === 'email' ? await User.exists({ email: normalized }) : await User.exists({ phone: normalized });
        if (!alreadyUsed) await issueOtp({ target: normalized, purpose: channel === 'email' ? 'verify_email' : 'verify_phone', channel });
        res.status(202).json({ message: 'If the contact can be used for registration and delivery is configured, a code will arrive shortly.' });
    } catch (error) {
        console.error('Registration verification delivery failed.', { error: error.name, code: error.code });
        res.status(202).json({ message: 'If the contact can be used for registration and delivery is configured, a code will arrive shortly.' });
    }
};
