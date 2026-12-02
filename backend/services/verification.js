const crypto = require('crypto');
const VerificationToken = require('../models/VerificationToken');

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;
const attempts = new Map();

function hashToken(token) { return crypto.createHmac('sha256', process.env.JWT_SECRET || '').update(token).digest('hex'); }
function rateLimit(key) {
  const now = Date.now();
  const last = attempts.get(key) || 0;
  if (now - last < RESEND_WAIT_MS) return false;
  attempts.set(key, now);
  if (attempts.size > 10000) for (const [entry, time] of attempts) if (now - time > 3600000) attempts.delete(entry);
  return true;
}

async function sendEmailOtp(email, otp) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Email verification is unavailable until RESEND_API_KEY and EMAIL_FROM are configured.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: 'DriveXpress verification code', text: `Your DriveXpress verification code is ${otp}. It expires in 10 minutes.` }),
  });
  if (!response.ok) throw new Error('The verification email could not be sent.');
}

async function sendSecurityEmail(email, message) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Email notifications require RESEND_API_KEY and EMAIL_FROM.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: 'DriveXpress account security notice', text: message }),
  });
  if (!response.ok) throw new Error('Security email could not be sent.');
}

async function sendSmsOtp(phone, otp) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) throw new Error('SMS verification is unavailable until Twilio credentials are configured.');
  const body = new URLSearchParams({ To: phone, From: TWILIO_FROM_NUMBER, Body: `DriveXpress verification code: ${otp}. Expires in 10 minutes.` });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  });
  if (!response.ok) throw new Error('The verification SMS could not be sent.');
}

async function issueOtp({ user = null, target, purpose, channel }) {
  const normalizedTarget = channel === 'email' ? target.trim().toLowerCase() : target.trim();
  if (!rateLimit(`${channel}:${normalizedTarget}:${purpose}`)) throw new Error('Please wait one minute before requesting another code.');
  if (await VerificationToken.exists({ target: normalizedTarget, purpose, createdAt: { $gt: new Date(Date.now() - RESEND_WAIT_MS) } })) throw new Error('Please wait one minute before requesting another code.');
  const otp = crypto.randomInt(0, 1000000).toString().padStart(6, '0');
  const record = await VerificationToken.create({ user, purpose, target: normalizedTarget, tokenHash: hashToken(otp), expiresAt: new Date(Date.now() + OTP_TTL_MS) });
  try {
    if (channel === 'email') await sendEmailOtp(normalizedTarget, otp);
    else await sendSmsOtp(normalizedTarget, otp);
  } catch (error) { await record.deleteOne(); throw error; }
}

async function consumeOtp({ user, target, purpose, otp }) {
  if (!/^\d{6}$/.test(String(otp || ''))) return null;
  const query = { purpose, target: target.trim().toLowerCase(), expiresAt: { $gt: new Date() }, verifiedAt: null };
  if (user) query.user = user;
  const token = await VerificationToken.findOne(query).sort({ createdAt: -1 });
  if (!token || token.attempts >= 5) return null;
  if (token.tokenHash !== hashToken(String(otp))) { await VerificationToken.updateOne({ _id: token._id }, { $inc: { attempts: 1 } }); return null; }
  token.verifiedAt = new Date();
  await token.save();
  return token;
}

module.exports = { issueOtp, consumeOtp, hashToken, sendSecurityEmail };
