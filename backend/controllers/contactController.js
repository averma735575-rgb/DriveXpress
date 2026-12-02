const ContactMessage = require('../models/ContactMessage');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9().\s-]{7,24}$/;

exports.createContactMessage = async (req, res) => {
    const { fullName, email, phone, subject, message } = req.body || {};
    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (!cleanName || cleanName.length > 100) return res.status(400).json({ message: 'Enter a name up to 100 characters.' });
    if (!emailPattern.test(cleanEmail) || cleanEmail.length > 254) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!phonePattern.test(cleanPhone)) return res.status(400).json({ message: 'Enter a valid phone number.' });
    if (!cleanSubject || cleanSubject.length > 120) return res.status(400).json({ message: 'Select a subject.' });
    if (cleanMessage.length < 10 || cleanMessage.length > 5000) return res.status(400).json({ message: 'Message must be between 10 and 5000 characters.' });

    try {
        await ContactMessage.create({ fullName: cleanName, email: cleanEmail, phone: cleanPhone, subject: cleanSubject, message: cleanMessage });
        res.status(201).json({ message: 'Your message has been received.' });
    } catch (err) {
        res.status(500).json({ message: 'Unable to save your message right now.' });
    }
};
