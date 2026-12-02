require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

async function promoteAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !process.env.MONGO_URI) throw new Error('Set ADMIN_EMAIL and MONGO_URI in backend/.env first.');
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account exists for ${email}. Register that account, then run this script again.`);
  user.isAdmin = true;
  user.isActive = true;
  await user.save();
  console.log(`Administrator role enabled for ${email}.`);
}

promoteAdmin().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
