require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

async function seedAdmin() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
  if (password.length < 10 || password.length > 128) throw new Error('ADMIN_PASSWORD must be between 10 and 128 characters.');
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in backend/.env first.');

  await mongoose.connect(process.env.MONGO_URI);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.password = await bcrypt.hash(password, 12);
    existing.isAdmin = true;
    existing.isActive = true;
    existing.tokenVersion = (existing.tokenVersion || 0) + 1;
    await existing.save();
  } else {
    await User.create({
      name: 'DriveXpress Administrator',
      phone: '+910000000000',
      city: 'Local',
      email,
      password: await bcrypt.hash(password, 12),
      isAdmin: true,
      isActive: true,
      emailVerified: true,
      isVerified: true,
      termsAcceptedAt: new Date(),
    });
  }
  console.log(`Administrator account ready: ${email}`);
}

seedAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
