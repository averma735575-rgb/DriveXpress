const mongoose = require('mongoose');

const CarSchema = new mongoose.Schema({
    name: { type: String, required: true },
    model: { type: String, default: '' },
    price: { type: Number, required: true }, // Price per hour
    image: { type: String, required: true },
    category: { type: String, default: 'Hatchback', enum: ['SUV', 'EV', 'Sedan', 'Hatchback', 'Luxury'] },
    fuelType: { type: String, enum: ['Petrol', 'Diesel', 'Electric', 'CNG', 'Hybrid', 'Other'], default: 'Other' },
    seats: { type: Number, min: 1, max: 12, default: 5 },
    selfDrive: { type: Boolean, default: true },
    chauffeur: { type: Boolean, default: true },
    available: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Car', CarSchema);
