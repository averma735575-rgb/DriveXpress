const Car = require('../models/Car');
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
// 1. Database se saari cars laane ka function
exports.getAllCars = async (req, res) => {
    try {
        const { search = '', category, sort } = req.query;
        const query = { name: { $regex: search, $options: 'i' } };
        if (category && category !== 'All') query.category = category;
        const cars = await Car.find(query).sort(sort === 'price-asc' ? { price: 1 } : { createdAt: -1 });
        res.json(cars);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// 2. Database mein ek sath 6 gaadiyan daalne ka function (Testing ke liye)
exports.addDummyCars = async (req, res) => {
    try {
        const carsData = [
            { name: "Mahindra Thar (4x4)", price: 400, image: "https://stimg.cardekho.com/images/car-images/930x620/Mahindra/Thar/6723/1723640626958/221_Rage-Red_9e0100.jpg?tr=w-898", category: "SUV" },
            { name: "Tata Nexon EV", price: 300, image: "https://cars.tatamotors.bt/images/Features-M.jpg", category: "EV" },
            { name: "Hyundai Creta", price: 250, image: "https://stimg.cardekho.com/images/cms/carnewsimages/editorimages/65a7bdc888f7b.jpg", category: "SUV" },
            { name: "Maruti Swift", price: 150, image: "https://imgd-ct.aeplcdn.com/1280x720/n/cw/ec/159099/swift-exterior-left-front-three-quarter-26.jpeg?isig=0&q=80", category: "Hatchback" },
            { name: "Toyota Fortuner", price: 500, image: "https://imgd-ct.aeplcdn.com/1056x660/n/cw/ec/204616/fortuner-front-view.jpeg?isig=0&q=80", category: "SUV" },
            { name: "Honda City", price: 200, image: "https://cdn-s3.autocarindia.com/Honda/City/_AAB1926.JPG?w=1200", category: "Sedan" },
            { name: "Hyundai i20", price: 180, image: "/cars/hyundai-i20.jpeg", category: "Hatchback" },
            { name: "Maruti Suzuki Baleno", price: 190, image: "/cars/maruti-suzuki-baleno.jxl", category: "Hatchback" },
            { name: "Tata Punch", price: 220, image: "https://abrbuzz.co.za/images/2025/september/1800TATAPUNCH_073.jpg", category: "SUV" },
            { name: "Kia Sonet", price: 240, image: "https://images10.gaadi.com/usedcar_image/5113777/original/processed_8c6b0a3e-ed44-428a-a308-7b8479387db9.png", category: "SUV" }
        ];

        const results = await Promise.all(carsData.map(({ image, ...car }) => Car.updateOne({ name: car.name }, { $set: { image }, $setOnInsert: car }, { upsert: true })));
        const added = results.filter((result) => result.upsertedCount).length;
        res.json({ message: `${added} nayi gaadiyan database mein add ho gayi!` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.createCar = async (req, res) => {
    try {
        const data = normalizeCar(req.body);
        const car = await Car.create(data);
        res.status(201).json(car);
    } catch (err) {
        res.status(400).json({ message: err.message || 'Unable to create car.' });
    }
};

const normalizeCar = (body = {}) => {
    const { name, model = '', price, image, category, fuelType = 'Other', seats = 5, selfDrive = true, chauffeur = true, available = true } = body;
    if (typeof name !== 'string' || !name.trim() || typeof image !== 'string' || !image.trim() || !category || !Number.isFinite(Number(price)) || Number(price) <= 0) {
        throw new Error('Valid car name, image, category and rental price are required.');
    }
    const seatCount = Number(seats);
    if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 12) throw new Error('Seating capacity must be between 1 and 12.');
    return { name: name.trim(), model: String(model).trim(), price: Number(price), image: image.trim(), category, fuelType, seats: seatCount, selfDrive: Boolean(selfDrive), chauffeur: Boolean(chauffeur), available: Boolean(available) };
};

exports.updateCar = async (req, res) => {
    try {
        const car = await Car.findByIdAndUpdate(req.params.id, { $set: normalizeCar(req.body) }, { new: true, runValidators: true });
        if (!car) return res.status(404).json({ message: 'Car not found.' });
        res.json(car);
    } catch (err) {
        res.status(400).json({ message: err.message || 'Unable to update car.' });
    }
};

exports.uploadCarImage = async (req, res) => {
    try {
        const { mimeType, data } = req.body || {};
        const extensionByType = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
        const extension = extensionByType[mimeType];
        if (!extension || typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return res.status(400).json({ message: 'Upload a JPG, PNG, or WebP image.' });
        const buffer = Buffer.from(data, 'base64');
        if (!buffer.length || buffer.length > 5 * 1024 * 1024) return res.status(400).json({ message: 'Image must be smaller than 5 MB.' });
        const signatures = { jpg: buffer[0] === 0xff && buffer[1] === 0xd8, png: buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), webp: buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' };
        if (!signatures[extension]) return res.status(400).json({ message: 'Image content does not match its file type.' });
        const filename = `${crypto.randomUUID()}.${extension}`;
        const uploadDirectory = path.join(__dirname, '..', 'uploads');
        await fs.mkdir(uploadDirectory, { recursive: true });
        await fs.writeFile(path.join(uploadDirectory, filename), buffer, { flag: 'wx' });
        const origin = process.env.PUBLIC_API_ORIGIN || `${req.protocol}://${req.get('host')}`;
        res.status(201).json({ image: `${origin}/uploads/${filename}` });
    } catch (error) {
        res.status(500).json({ message: 'Unable to upload image.' });
    }
};

exports.deleteCar = async (req, res) => {
    try {
        const car = await Car.findByIdAndDelete(req.params.id);
        if (!car) return res.status(404).json({ message: 'Car not found.' });
        res.json({ message: 'Car removed successfully.' });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};
