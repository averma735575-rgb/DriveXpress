import { useEffect, useState } from 'react';
import CarImage from './CarImage';
import { API } from '../../../services/api';

const localDate = (hours = 1) => {
  const date = new Date(Date.now() + hours * 3600000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

function BookingModal({ car, onClose }) {
  const [pickupAt, setPickupAt] = useState(localDate(1));
  const [dropAt, setDropAt] = useState(localDate(5));
  const [withDriver, setWithDriver] = useState(false);
  const [quote, setQuote] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [pickupLocation, setPickupLocation] = useState('');
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`${API}/bookings/quote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ carId: car._id, pickupAt, dropAt, withDriver }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setQuote(data); setMessage('Available for this time slot');
      } catch (error) { setQuote(null); setMessage(error.message); }
    }, 300);
    return () => clearTimeout(timer);
  }, [car._id, pickupAt, dropAt, withDriver]);

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) return;
    fetch(`${API}/account/addresses`, { headers: { Authorization: `Bearer ${token}` } }).then((response) => response.ok ? response.json() : []).then((list) => {
      setAddresses(list);
      const preferred = list.find((item) => item.isDefault) || list[0];
      if (preferred) setPickupLocation([preferred.line1, preferred.city, preferred.state, preferred.pinCode].filter(Boolean).join(', '));
    }).catch(() => {});
  }, []);

  const loadRazorpay = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true); script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const book = async () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) return setMessage('Booking ke liye pehle login karein.');
    setBusy(true);
    try {
      const response = await fetch(`${API}/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ carId: car._id, pickupAt, dropAt, pickupLocation, withDriver }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (data.demoMode) { setMessage('Booking saved! Razorpay keys add karne par live payment enable hoga.'); return; }
      if (!await loadRazorpay()) throw new Error('Payment window load nahi hua.');
      new window.Razorpay({ key: data.keyId, amount: data.order.amount, currency: 'INR', name: 'DriveXpress', description: car.name, order_id: data.order.id,
        handler: async (payment) => {
          const verify = await fetch(`${API}/bookings/verify-payment`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ bookingId: data.booking._id, ...payment }) });
          const result = await verify.json(); setMessage(result.message);
        }, theme: { color: '#ff5c35' }
      }).open();
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  };

  return <div className="modal-overlay" onMouseDown={onClose}>
    <div className="booking-modal" onMouseDown={(e) => e.stopPropagation()}>
      <button className="modal-close" onClick={onClose}>×</button>
      <div className="booking-heading"><CarImage src={car.image} alt={car.name} /><div><span>{car.category}</span><h2>{car.name}</h2><p>₹{car.price} per hour</p></div></div>
      <div className="date-grid">
        <label>Pickup date & time<input type="datetime-local" min={localDate(0)} value={pickupAt} onChange={(e) => setPickupAt(e.target.value)} /></label>
        <label>Drop date & time<input type="datetime-local" min={pickupAt} value={dropAt} onChange={(e) => setDropAt(e.target.value)} /></label>
      </div>
      {addresses.length>0&&<label className="booking-address-select">Use a saved pickup address<select value={pickupLocation} onChange={(e)=>setPickupLocation(e.target.value)}>{addresses.map((address)=><option key={address._id} value={[address.line1,address.city,address.state,address.pinCode].filter(Boolean).join(', ')}>{address.label}: {address.line1}, {address.city}</option>)}</select></label>}
      <label className="booking-address-select">Pickup location<input value={pickupLocation} onChange={(e)=>setPickupLocation(e.target.value)} placeholder="Enter pickup address" maxLength="500"/></label>
      <div className="drive-choice">
        <button className={!withDriver ? 'selected' : ''} onClick={() => setWithDriver(false)}><strong>Self-drive</strong><small>You drive the car</small></button>
        <button className={withDriver ? 'selected' : ''} onClick={() => setWithDriver(true)}><strong>With driver</strong><small>+ ₹300/day</small></button>
      </div>
      {quote && <div className="bill"><div><span>Rental ({quote.hours} hours)</span><b>₹{quote.rentalAmount}</b></div>{withDriver && <div><span>Driver charge</span><b>₹{quote.driverCharge}</b></div>}<div className="total"><span>Total payable</span><b>₹{quote.totalAmount}</b></div></div>}
      <p className={quote ? 'status success' : 'status error'}>{message}</p>
      <button className="pay-button" disabled={!quote || busy} onClick={book}>{busy ? 'Please wait...' : `Book & pay ${quote ? `₹${quote.totalAmount}` : ''}`}</button>
    </div>
  </div>;
}

export default BookingModal;
