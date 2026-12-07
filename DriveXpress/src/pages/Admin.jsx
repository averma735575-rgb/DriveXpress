import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CarImage from '../components/CarImage';
import { API } from '../services/api';
const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });

function Admin() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ name: '', price: '', image: '', category: 'SUV' });

  const load = async () => {
    const [carsResponse, bookingsResponse] = await Promise.all([fetch(`${API}/cars`), fetch(`${API}/bookings`, { headers: headers() })]);
    setCars(await carsResponse.json());
    if (bookingsResponse.ok) setBookings(await bookingsResponse.json());
  };
  useEffect(() => {
    if (!user?.isAdmin) return;
    Promise.all([fetch(`${API}/cars`), fetch(`${API}/bookings`, { headers: headers() })]).then(async ([carsResponse, bookingsResponse]) => {
      setCars(await carsResponse.json());
      if (bookingsResponse.ok) setBookings(await bookingsResponse.json());
    });
  }, [user?.isAdmin]);

  if (!user?.isAdmin) return <main className="admin-page"><div className="access-card"><h1>Admin access required</h1><p>Sign in with the account configured by <code>ADMIN_EMAIL</code> on the backend.</p><Link to="/">← Back to cars</Link></div></main>;

  const addCar = async (event) => {
    event.preventDefault();
    const response = await fetch(`${API}/cars`, { method: 'POST', headers: headers(), body: JSON.stringify({ ...form, price: Number(form.price) }) });
    const data = await response.json(); setMessage(response.ok ? 'Car added to the fleet.' : data.message);
    if (response.ok) { setForm({ name: '', price: '', image: '', category: 'SUV' }); load(); }
  };
  const removeCar = async (id) => { if (!confirm('Remove this car?')) return; await fetch(`${API}/cars/${id}`, { method: 'DELETE', headers: headers() }); load(); };

  return <main className="admin-page">
    <div className="admin-title"><div><span className="eyebrow">Owner workspace</span><h1>Admin dashboard</h1></div><Link to="/">View website →</Link></div>
    <div className="stats"><div><b>{cars.length}</b><span>Live cars</span></div><div><b>{bookings.length}</b><span>Total bookings</span></div><div><b>{bookings.filter((b) => b.status === 'confirmed').length}</b><span>Confirmed</span></div></div>
    <section className="admin-grid">
      <form className="admin-form" onSubmit={addCar}><h2>Add a new car</h2>
        <label>Car name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Toyota Innova" /></label>
        <div className="form-row"><label>Price / hour<input required min="1" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['SUV','EV','Sedan','Hatchback','Luxury'].map((x) => <option key={x}>{x}</option>)}</select></label></div>
        <label>Image URL<input required type="url" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://..." /></label>
        <button>Add car to fleet</button><p>{message}</p>
      </form>
      <div className="fleet-list"><h2>Fleet</h2>{cars.map((car) => <div key={car._id}><CarImage src={car.image} alt={car.name} /><span><b>{car.name}</b><small>{car.category} · ₹{car.price}/hr</small></span><button onClick={() => removeCar(car._id)}>Remove</button></div>)}</div>
    </section>
    <section className="booking-table"><h2>Recent bookings</h2><div className="table-scroll"><table><thead><tr><th>Customer</th><th>Car</th><th>Schedule</th><th>Type</th><th>Total</th><th>Status</th></tr></thead><tbody>{bookings.map((b) => <tr key={b._id}><td>{b.user?.name}<small>{b.user?.email}</small></td><td>{b.car?.name || 'Deleted car'}</td><td>{new Date(b.pickupAt).toLocaleString()}<small>to {new Date(b.dropAt).toLocaleString()}</small></td><td>{b.withDriver ? 'With driver' : 'Self-drive'}</td><td>₹{b.totalAmount}</td><td><span className={`badge ${b.status}`}>{b.status}</span></td></tr>)}</tbody></table></div></section>
  </main>;
}

export default Admin;
