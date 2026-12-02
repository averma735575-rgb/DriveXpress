const mongoose = require('mongoose');

const SiteSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'main' },
  aboutHeading: { type: String, default: 'About DriveXpress', maxlength: 160 },
  aboutBody: { type: String, default: '', maxlength: 3000 },
  mission: { type: String, default: '', maxlength: 1000 },
  vision: { type: String, default: '', maxlength: 1000 },
  contactWhatsApp: { type: String, default: '', maxlength: 24 },
  contactPhone: { type: String, default: '', maxlength: 24 },
  contactEmail: { type: String, default: '', maxlength: 254 },
  officeAddress: { type: String, default: '', maxlength: 500 },
  officeMapsUrl: { type: String, default: '', maxlength: 2000 },
  logoUrl: { type: String, default: '' },
  homepageBanner: { type: String, default: '' },
  footerDescription: { type: String, default: '', maxlength: 1000 },
}, { timestamps: true });

module.exports = mongoose.model('SiteSettings', SiteSettingsSchema);
