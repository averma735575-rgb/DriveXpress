import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CarImage from '../../cars/components/CarImage';
import { API } from '../../../services/api';
import './AdminDashboard.css';

const navItems = [
  ['overview', 'Dashboard', 'grid'], ['cars', 'Manage Cars', 'car'], ['bookings', 'Car Bookings', 'calendar'],
  ['customers', 'Manage Customers', 'people'], ['categories', 'Car Categories', 'layers'], ['drivers', 'Manage Drivers', 'steering'],
  ['payments', 'Payments & Transactions', 'card'], ['offers', 'Offers & Banners', 'tag'], ['messages', 'Contact Messages', 'mail'],
  ['content', 'Content Management', 'file'], ['reports', 'Reports & Analytics', 'chart'], ['support', 'Support Requests', 'mail'], ['settings', 'Settings', 'settings'],
];
const emptyCar = { name: '', model: '', category: 'SUV', fuelType: 'Other', seats: 5, price: '', image: '', available: true, selfDrive: true, chauffeur: true };
const emptyDriver = { name: '', phone: '', email: '', licenseNumber: '', available: true };
const emptyOffer = { title: '', description: '', code: '', image: '', active: true };

function Icon({ name }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    car: <><path d="M3 15v-3l2-5h12l4 5v3h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3Z"/><path d="m5 7 2-3h9l2 3M4 12h16"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    people: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    steering: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3.5 9h5l3.5 3 3.5-3h5"/></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></>,
    tag: <><path d="M20 13 13 20 3 10V4h6l11 9Z"/><circle cx="7.5" cy="8" r="1"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    file: <><path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h5M8 13h8M8 17h8"/></>,
    chart: <><path d="M3 3v18h18M8 16v-5M13 16V6M18 16v-8"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></>,
    menu: <><path d="M3 6h18M3 12h18M3 18h18"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></>,
  };
  return <svg className="admin-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name] || paths.grid}</svg>;
}

const money = (amount = 0) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const shortDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function AdminDashboard() {
  const navigate = useNavigate();
  const [active, setActive] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [auth, setAuth] = useState('checking');
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState(null);
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({});
  const [carEditor, setCarEditor] = useState(null);
  const [driverEditor, setDriverEditor] = useState(null);
  const [offerEditor, setOfferEditor] = useState(null);
  const [customerHistory, setCustomerHistory] = useState(null);
  const [customerDocuments, setCustomerDocuments] = useState(null);
  const [supportRequests, setSupportRequests] = useState([]);
  const [customerQuery, setCustomerQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [chartPeriod, setChartPeriod] = useState('weekly');

  const request = useCallback(async (path, options = {}) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) {
      const requestError = new Error(data.message || 'Request failed.');
      requestError.status = response.status;
      throw requestError;
    }
    return data;
  }, []);

  const loadOverview = useCallback(async (period = chartPeriod) => setOverview(await request(`/admin/overview?period=${period}`)), [chartPeriod, request]);
  const loadSection = useCallback(async (section) => {
    setError('');
    try {
      if (section === 'cars') setCars(await request('/admin/cars'));
      if (section === 'bookings' || section === 'payments') setBookings(await request('/admin/bookings'));
      if (section === 'customers') setCustomers(await request('/admin/customers'));
      if (section === 'support') setSupportRequests(await request('/admin/support'));
      if (section === 'categories') setCategories(await request('/admin/categories'));
      if (section === 'drivers') setDrivers(await request('/admin/drivers'));
      if (section === 'offers') setOffers(await request('/admin/offers'));
      if (section === 'messages') setMessages(await request('/admin/messages'));
      if (section === 'content' || section === 'settings') setSettings(await request('/admin/settings'));
      if (section === 'reports') { setBookings(await request('/admin/bookings')); await loadOverview(); }
    } catch (loadError) { setError(loadError.message); }
  }, [loadOverview, request]);

  useEffect(() => {
    const savedUser = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null');
    setAdmin(savedUser);
    if (!localStorage.getItem('token') && !sessionStorage.getItem('token')) { setAuth('denied'); return; }
    request('/admin/overview').then((data) => { setOverview(data); setAuth('ready'); }).catch((requestError) => {
      setAuth('denied');
      setError(requestError.message);
    });
  }, [request]);

  useEffect(() => { if (auth === 'ready' && active !== 'overview') loadSection(active); }, [active, auth, loadSection]);

  const selectSection = (section) => { setActive(section); setMobileSidebar(false); setNotice(''); };
  const logout = async () => {
    try { await request('/auth/logout', { method: 'POST' }); } catch { /* Remove the local session even if the server is unavailable. */ }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/');
  };

  const saveCar = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const { id, ...data } = carEditor;
      await request(id ? `/admin/cars/${id}` : '/admin/cars', { method: id ? 'PUT' : 'POST', body: JSON.stringify({ ...data, price: Number(data.price), seats: Number(data.seats) }) });
      setCarEditor(null); setNotice(id ? 'Car updated.' : 'Car added to fleet.');
      setCars(await request('/admin/cars')); await loadOverview();
    } catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  };
  const uploadCarImage = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Choose an image smaller than 5 MB.'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Upload a JPG, PNG, or WebP image.'); return; }
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file);
    });
    try {
      setSaving(true);
      const result = await request('/admin/cars/image', { method: 'POST', body: JSON.stringify({ mimeType: file.type, data: base64 }) });
      setCarEditor((current) => ({ ...current, image: result.image }));
      setNotice('Image uploaded. Save the car to apply it.');
    } catch (uploadError) { setError(uploadError.message); }
    finally { setSaving(false); }
  };
  const uploadOfferImage = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Choose an image smaller than 5 MB.'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Upload a JPG, PNG, or WebP image.'); return; }
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file);
    });
    try {
      setSaving(true); setError('');
      const result = await request('/admin/cars/image', { method: 'POST', body: JSON.stringify({ mimeType: file.type, data: base64 }) });
      setOfferEditor((current) => current ? { ...current, image: result.image } : current);
      setNotice('Banner image uploaded. Save the offer to apply it.');
    } catch (uploadError) { setError(uploadError.message); }
    finally { setSaving(false); }
  };
  const deleteCar = async (car) => {
    if (!confirm(`Delete ${car.name}?`)) return;
    try { await request(`/admin/cars/${car._id}`, { method: 'DELETE' }); setCars((items) => items.filter((item) => item._id !== car._id)); await loadOverview(); setNotice('Car deleted.'); }
    catch (deleteError) { setError(deleteError.message); }
  };
  const updateBooking = async (bookingId, update) => {
    try { const updated = await request(`/admin/bookings/${bookingId}`, { method: 'PATCH', body: JSON.stringify(update) }); setBookings((items) => items.map((item) => item._id === bookingId ? updated : item)); await loadOverview(); }
    catch (updateError) { setError(updateError.message); }
  };
  const toggleCustomer = async (customer) => {
    try { const updated = await request(`/admin/customers/${customer._id}/active`, { method: 'PATCH', body: JSON.stringify({ active: !customer.isActive }) }); setCustomers((items) => items.map((item) => item._id === updated._id ? { ...item, isActive: updated.isActive } : item)); }
    catch (toggleError) { setError(toggleError.message); }
  };
  const openCustomerHistory = async (customer) => {
    try { setCustomerHistory({ customer, bookings: await request(`/admin/customers/${customer._id}/bookings`) }); }
    catch (historyError) { setError(historyError.message); }
  };
  const openCustomerDocuments = async (customer) => {
    try { setCustomerDocuments({ customer, documents: await request(`/admin/customers/${customer._id}/documents`) }); }
    catch (documentsError) { setError(documentsError.message); }
  };
  const reviewDocument = async (documentId, status) => {
    try { await request(`/admin/documents/${documentId}/review`, { method: 'PATCH', body: JSON.stringify({ status }) }); setCustomerDocuments((current) => ({ ...current, documents: current.documents.map((document) => document._id === documentId ? { ...document, status } : document) })); setNotice(`Document ${status}.`); }
    catch (reviewError) { setError(reviewError.message); }
  };
  const openAdminDocument = async (documentId) => {
    try { const response = await fetch(`${API}/admin/documents/${documentId}/download`, { headers: { Authorization: `Bearer ${localStorage.getItem('token') || sessionStorage.getItem('token')}` } }); if (!response.ok) throw new Error('Unable to download private document.'); const url = URL.createObjectURL(await response.blob()); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000); }
    catch (downloadError) { setError(downloadError.message); }
  };
  const setMessageRead = async (message, read) => {
    try { const updated = await request(`/admin/messages/${message._id}`, { method: 'PATCH', body: JSON.stringify({ read }) }); setMessages((items) => items.map((item) => item._id === updated._id ? updated : item)); await loadOverview(); }
    catch (messageError) { setError(messageError.message); }
  };
  const saveMessageReply = async (message) => {
    try { const updated = await request(`/admin/messages/${message._id}`, { method: 'PATCH', body: JSON.stringify({ replyDraft: message.replyDraft || '' }) }); setMessages((items) => items.map((item) => item._id === updated._id ? updated : item)); setNotice('Reply draft saved. Use the email link to send it.'); }
    catch (replyError) { setError(replyError.message); }
  };
  const deleteMessage = async (message) => {
    if (!confirm('Delete this contact message?')) return;
    try { await request(`/admin/messages/${message._id}`, { method: 'DELETE' }); setMessages((items) => items.filter((item) => item._id !== message._id)); await loadOverview(); }
    catch (deleteError) { setError(deleteError.message); }
  };
  const saveDriver = async (event) => {
    event.preventDefault();
    try { const { id, ...data } = driverEditor; await request(id ? `/admin/drivers/${id}` : '/admin/drivers', { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }); setDriverEditor(null); setDrivers(await request('/admin/drivers')); }
    catch (saveError) { setError(saveError.message); }
  };
  const saveOffer = async (event) => {
    event.preventDefault();
    try { const { id, ...data } = offerEditor; await request(id ? `/admin/offers/${id}` : '/admin/offers', { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }); setOfferEditor(null); setOffers(await request('/admin/offers')); }
    catch (saveError) { setError(saveError.message); }
  };
  const saveSettings = async (event) => {
    event.preventDefault();
    try { setSettings(await request('/admin/settings', { method: 'PUT', body: JSON.stringify(settings) })); setNotice('Website content and contact settings saved.'); }
    catch (saveError) { setError(saveError.message); }
  };
  const exportBookings = () => {
    const rows = [['Booking ID', 'Customer', 'Email', 'Car', 'Pickup', 'Return', 'Status', 'Payment', 'Revenue'], ...bookings.map((booking) => [booking._id, booking.user?.name || '', booking.user?.email || '', booking.car?.name || '', booking.pickupAt, booking.dropAt, booking.status, booking.paymentStatus, booking.paymentStatus === 'paid' ? booking.totalAmount : 0])];
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); link.download = 'drivexpress-booking-report.csv'; link.click(); URL.revokeObjectURL(link.href);
  };

  const pageTitle = navItems.find(([key]) => key === active)?.[1] || 'Dashboard';
  const s = overview?.stats || {};
  const stats = [
    ['Total Cars', s.totalCars, 'car', 'green'], ['Available Cars', s.availableCars, 'car', 'blue'],
    ['Total Bookings', s.totalBookings, 'calendar', 'orange'], ['Active Bookings', s.activeBookings, 'calendar', 'green'],
    ['Total Customers', s.totalCustomers, 'people', 'purple'], ['Total Revenue', money(s.totalRevenue), 'card', 'orange'],
    ['Pending Bookings', s.pendingBookings, 'bell', 'blue'], ['Cancelled Bookings', s.cancelledBookings, 'file', 'red'],
  ];
  const maxDaily = Math.max(1, ...(overview?.days || []).map((day) => day.bookings));
  const bookingTotal = Object.values(overview?.statusCounts || {}).reduce((sum, count) => sum + count, 0) || 1;
  const donut = useMemo(() => {
    const parts = [['confirmed', '#1d6048'], ['pending', '#ff9f43'], ['rejected', '#ff5733'], ['cancelled', '#e44b4b']];
    let cursor = 0;
    return parts.map(([key, color]) => { const start = cursor; cursor += ((overview?.statusCounts?.[key] || 0) / bookingTotal) * 100; return `${color} ${start}% ${cursor}%`; }).join(', ');
  }, [bookingTotal, overview]);

  const statCards = stats.map(([label, value, icon, tint]) => <article className={`admin-stat-card ${tint}`} key={label}><span className="admin-stat-icon"><Icon name={icon}/></span><div><small>{label}</small><strong>{value ?? 0}</strong></div></article>);
  const bookingTable = (rows, paymentMode = false) => <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Booking</th><th>Customer</th><th>Car</th><th>Pickup / Return</th><th>Amount</th><th>Status</th>{paymentMode && <th>Payment</th>}</tr></thead><tbody>{rows.map((booking) => <tr key={booking._id}>
    <td><strong>#{booking._id.slice(-7).toUpperCase()}</strong><small>{shortDate(booking.createdAt)}</small></td>
    <td>{booking.user?.name || 'Customer'}<small>{booking.user?.email}</small></td><td>{booking.car?.name || 'Removed car'}<small>{booking.withDriver ? 'Chauffeur' : 'Self-drive'}</small></td>
    <td>{shortDate(booking.pickupAt)}<small>to {shortDate(booking.dropAt)}</small></td><td>{money(booking.totalAmount)}</td>
    <td><select className={`status-select ${booking.status}`} value={booking.status} onChange={(event) => updateBooking(booking._id, { status: event.target.value })}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></select></td>
    {paymentMode && <td><select className={`status-select ${booking.paymentStatus}`} value={booking.paymentStatus} onChange={(event) => updateBooking(booking._id, { paymentStatus: event.target.value })}><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option></select></td>}
  </tr>)}</tbody></table>{!rows.length && <div className="admin-empty">No bookings yet.</div>}</div>;

  if (auth === 'checking') return <main className="admin-auth-state">Loading secure admin workspace…</main>;
  if (auth !== 'ready') return <main className="admin-auth-state"><div className="admin-denied"><span className="admin-lock">!</span><h1>Admin access required</h1><p>{error || 'Sign in with an account configured as an administrator.'}</p><p>Server configuration must include <code>JWT_SECRET</code> and <code>ADMIN_EMAIL</code>. The email is never stored in frontend code.</p><Link to="/admin/login">Admin sign in</Link><Link to="/">Return to DriveXpress</Link></div></main>;

  return <div className={`admin-shell${collapsed ? ' sidebar-collapsed' : ''}${mobileSidebar ? ' mobile-sidebar-open' : ''}`}>
    <button className="admin-sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileSidebar(false)} />
    <aside className="admin-sidebar">
      <Link className="admin-brand" to="/"><img src="/drivexpress-admin-logo.png" alt="DriveXpress"/><span>ADMIN PANEL</span></Link>
      <nav className="admin-nav" aria-label="Admin dashboard sections">
        {navItems.map(([key, label, icon]) => <button key={key} className={active === key ? 'admin-nav-item active' : 'admin-nav-item'} title={collapsed ? label : undefined} onClick={() => selectSection(key)}><Icon name={icon}/><span>{label}</span>{key === 'messages' && overview?.unreadMessages > 0 && <b className="sidebar-badge">{overview.unreadMessages}</b>}</button>)}
      </nav>
      <button className="admin-nav-item logout-nav" onClick={logout}><Icon name="logout"/><span>Logout</span></button>
    </aside>

    <section className="admin-workspace">
      <header className="admin-topbar">
        <button className="sidebar-toggle" aria-label="Toggle sidebar" onClick={() => { setCollapsed(!collapsed); setMobileSidebar(!mobileSidebar); }}><Icon name="menu"/></button>
        <div className="admin-top-title"><span>DriveXpress Admin</span><strong>{pageTitle}</strong></div>
        <div className="admin-top-actions">
          <button className="admin-notification" aria-label={`${overview?.unreadMessages || 0} unread contact messages`} onClick={() => selectSection('messages')}><Icon name="bell"/>{overview?.unreadMessages > 0 && <i/>}</button>
          <div className="admin-profile-wrap">
            <button className="admin-profile" onClick={() => setProfileOpen(!profileOpen)}>{admin?.profilePicture?<img src={admin.profilePicture} alt=""/>:<span>{(admin?.name || 'Admin').slice(0, 1).toUpperCase()}</span>}<b>{admin?.name || 'Admin'}</b><small>⌄</small></button>
            {profileOpen && <div className="admin-profile-menu"><strong>{admin?.email || 'Administrator'}</strong><Link to="/account/profile" onClick={()=>setProfileOpen(false)}>My Profile & Edit Profile</Link><Link to="/account/settings" onClick={()=>setProfileOpen(false)}>Change Password / Security</Link><button onClick={logout}><Icon name="logout"/>Sign out</button></div>}
          </div>
        </div>
      </header>
      <main className="admin-content">
        {error && <div className="admin-alert error" role="alert">{error}<button onClick={() => setError('')}>×</button></div>}
        {notice && <div className="admin-alert success" role="status">{notice}<button onClick={() => setNotice('')}>×</button></div>}
        {active === 'overview' && <>
          <section className="admin-welcome"><div><span>OWNER WORKSPACE</span><h1>Welcome to <em>DriveXpress</em> Admin Dashboard</h1><p>Manage your cars, bookings, customers, and website content from one place.</p></div></section>
          <section className="admin-stats-grid">{statCards}</section>
          <section className="admin-analytics-grid">
            <article className="admin-panel"><div className="admin-panel-head"><div><span className="admin-kicker">Booking activity</span><h2>Booking Overview</h2></div><div className="table-actions"><select className="status-select" value={chartPeriod} onChange={(event)=>{setChartPeriod(event.target.value);loadOverview(event.target.value);}}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><button className="admin-quiet-button" onClick={() => selectSection('reports')}>View report ↗</button></div></div>
              <div className="booking-bars">{(overview?.days || []).map((day) => <div className="booking-bar-column" key={day.date} title={`${day.bookings} bookings`}><span>{day.bookings}</span><div><i style={{ height: `${Math.max(4, (day.bookings / maxDaily) * 100)}%` }}/></div><small>{day.label}</small></div>)}</div>
            </article>
            <article className="admin-panel"><div className="admin-panel-head"><div><span className="admin-kicker">All time</span><h2>Booking Status</h2></div></div>
              <div className="booking-status-panel"><div className="booking-donut" style={{ background: `conic-gradient(${donut})` }}><span><b>{s.totalBookings || 0}</b><small>Bookings</small></span></div><div className="status-legend">{[['confirmed','Confirmed','#1d6048'],['pending','Pending','#ff9f43'],['rejected','Rejected','#ff5733'],['cancelled','Cancelled','#e44b4b']].map(([key,label,color])=><div key={key}><i style={{background:color}}/><span>{label}</span><b>{overview?.statusCounts?.[key] || 0} <small>({Math.round(((overview?.statusCounts?.[key] || 0) / bookingTotal) * 100)}%)</small></b></div>)}</div></div>
            </article>
          </section>
          <section className="admin-lower-grid"><article className="admin-panel"><div className="admin-panel-head"><h2>Recent Bookings</h2><button className="admin-quiet-button" onClick={() => selectSection('bookings')}>View all →</button></div>{bookingTable(overview?.recentBookings || [])}</article>
            <article className="admin-panel"><div className="admin-panel-head"><h2>Quick Actions</h2></div><div className="admin-quick-actions"><button onClick={() => { selectSection('cars'); setCarEditor({ ...emptyCar }); }}><Icon name="plus"/><span>Add New Car</span></button><button onClick={() => selectSection('bookings')}><Icon name="calendar"/><span>Review Bookings</span></button><button onClick={() => selectSection('offers')}><Icon name="tag"/><span>Manage Offers</span></button><button onClick={() => selectSection('content')}><Icon name="file"/><span>Edit Website Content</span></button></div></article>
          </section>
        </>}

        {active === 'cars' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Fleet inventory</span><h2>Manage Cars</h2></div><button className="admin-primary-button" onClick={() => setCarEditor({ ...emptyCar })}><Icon name="plus"/>Add Car</button></div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Vehicle</th><th>Category</th><th>Fuel / Seats</th><th>Price / hour</th><th>Options</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{cars.map((car)=><tr key={car._id}><td><span className="admin-car-cell"><CarImage src={car.image} alt={car.name}/><span><b>{car.name}</b><small>{car.model || 'Model not set'}</small></span></span></td><td>{car.category}</td><td>{car.fuelType} · {car.seats} seats</td><td>{money(car.price)}</td><td>{[car.selfDrive&&'Self-drive',car.chauffeur&&'Chauffeur'].filter(Boolean).join(', ')||'—'}</td><td><span className={car.available?'availability available':'availability unavailable'}>{car.available?'Available':'Unavailable'}</span></td><td><div className="table-actions"><button onClick={()=>setCarEditor({...car,id:car._id})}>Edit</button><button className="danger-text" onClick={()=>deleteCar(car)}>Delete</button></div></td></tr>)}</tbody></table>{!cars.length&&<div className="admin-empty">No cars in the fleet.</div>}</div>
        </section>}

        {(active === 'bookings' || active === 'payments') && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Reservations</span><h2>{active==='payments'?'Payments & Transactions':'Car Bookings'}</h2></div><button className="admin-primary-button outline" onClick={exportBookings}><Icon name="download"/>Export CSV</button></div>{bookingTable(bookings,active==='payments')}</section>}

        {active === 'customers' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Customer accounts</span><h2>Manage Customers</h2></div><label className="admin-customer-search"><span>Search customers</span><input value={customerQuery} onChange={(event)=>setCustomerQuery(event.target.value)} placeholder="Name, email, phone or city"/></label><span className="admin-count">{customers.length} customers</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer</th><th>Phone</th><th>City</th><th>Verification</th><th>Bookings</th><th>Paid total</th><th>Account</th><th>Actions</th></tr></thead><tbody>{customers.filter((customer)=>`${customer.name} ${customer.email} ${customer.phone} ${customer.city}`.toLowerCase().includes(customerQuery.toLowerCase())).map((customer)=><tr key={customer._id}><td><b>{customer.name}</b><small>{customer.email}</small></td><td>{customer.phone}</td><td>{customer.city}</td><td>Email {customer.emailVerified?'✓':'—'} · Mobile {customer.phoneVerified?'✓':'—'}</td><td>{customer.bookings}</td><td>{money(customer.paidTotal)}</td><td><span className={customer.isActive?'availability available':'availability unavailable'}>{customer.isActive?'Active':'Inactive'}</span></td><td><div className="table-actions"><button onClick={()=>openCustomerHistory(customer)}>Bookings / Payments</button><button onClick={()=>openCustomerDocuments(customer)}>Documents</button><button className={customer.isActive?'danger-text':''} onClick={()=>toggleCustomer(customer)}>{customer.isActive?'Suspend':'Activate'}</button></div></td></tr>)}</tbody></table>{!customers.length&&<div className="admin-empty">No customer accounts found.</div>}</div></section>}

        {active === 'categories' && <section className="admin-module"><div className="admin-panel-head module-heading"><div><span className="admin-kicker">Fleet structure</span><h2>Car Categories</h2></div></div><div className="admin-category-grid">{categories.map((category)=><article className="admin-category-card" key={category.name}><span><Icon name={category.name==='EV'?'steering':'car'}/></span><h3>{category.name}</h3><p>{category.total} cars</p><small>{category.available} available</small></article>)}</div><p className="admin-muted-note">Categories are managed through the car inventory so every listing stays in a supported category.</p></section>}

        {active === 'drivers' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Chauffeur roster</span><h2>Manage Drivers</h2></div><button className="admin-primary-button" onClick={()=>setDriverEditor({...emptyDriver})}><Icon name="plus"/>Add Driver</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>License</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{drivers.map((driver)=><tr key={driver._id}><td><b>{driver.name}</b></td><td>{driver.phone}</td><td>{driver.email||'—'}</td><td>{driver.licenseNumber||'—'}</td><td>{driver.available?'Available':'Unavailable'}</td><td><div className="table-actions"><button onClick={()=>setDriverEditor({...driver,id:driver._id})}>Edit</button><button className="danger-text" onClick={async()=>{if(confirm('Delete this driver?')){await request(`/admin/drivers/${driver._id}`,{method:'DELETE'});setDrivers(await request('/admin/drivers'));}}}>Delete</button></div></td></tr>)}</tbody></table>{!drivers.length&&<div className="admin-empty">No drivers added yet.</div>}</div></section>}

        {active === 'offers' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Promotions</span><h2>Offers & Banners</h2></div><button className="admin-primary-button" onClick={()=>setOfferEditor({...emptyOffer})}><Icon name="plus"/>Add Offer</button></div><div className="admin-offers-grid">{offers.map((offer)=><article className="admin-offer-card" key={offer._id}>{offer.image&&<img src={offer.image} alt=""/>}<span className={offer.active?'availability available':'availability unavailable'}>{offer.active?'Active':'Inactive'}</span><h3>{offer.title}</h3><p>{offer.description}</p>{offer.code&&<code>{offer.code}</code>}<div className="table-actions"><button onClick={()=>setOfferEditor({...offer,id:offer._id})}>Edit</button><button className="danger-text" onClick={async()=>{if(confirm('Delete this offer?')){await request(`/admin/offers/${offer._id}`,{method:'DELETE'});setOffers(await request('/admin/offers'));}}}>Delete</button></div></article>)}{!offers.length&&<div className="admin-empty">No offers configured.</div>}</div></section>}

        {active === 'messages' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Customer enquiries</span><h2>Contact Messages</h2></div><span className="admin-count">{overview?.unreadMessages || 0} unread</span></div><div className="admin-message-list">{messages.map((message)=><article className={message.readAt?'admin-message-card':'admin-message-card unread'} key={message._id}><div className="admin-message-top"><div><b>{message.fullName}</b><span>{message.email} · {message.phone}</span></div><time>{shortDate(message.createdAt)}</time></div><h3>{message.subject}</h3><p>{message.message}</p><label>Reply draft<textarea value={message.replyDraft||''} onChange={(event)=>setMessages((items)=>items.map((item)=>item._id===message._id?{...item,replyDraft:event.target.value}:item))} placeholder="Write a reply to prepare in your email app" rows="2"/></label><div className="table-actions"><button onClick={()=>saveMessageReply(message)}>Save draft</button><a href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.subject}`)}&body=${encodeURIComponent(message.replyDraft||'')}`}>Open email reply</a><button onClick={()=>setMessageRead(message,!message.readAt)}>{message.readAt?'Mark unread':'Mark read'}</button><button className="danger-text" onClick={()=>deleteMessage(message)}>Delete</button></div></article>)}{!messages.length&&<div className="admin-empty">No contact messages have arrived.</div>}</div></section>}

        {active === 'support' && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Customer help desk</span><h2>Support Requests</h2></div><span className="admin-count">{supportRequests.filter((item)=>item.status==='open').length} open</span></div><div className="admin-message-list">{supportRequests.map((item)=><article className="admin-message-card" key={item._id}><div className="admin-message-top"><div><b>{item.subject}</b><span>{item.user?.name} · {item.user?.email} · {item.user?.phone}</span></div><time>{shortDate(item.createdAt)}</time></div><p>{item.message}</p><label>Reply<textarea value={item.adminReply||''} onChange={(event)=>setSupportRequests((items)=>items.map((row)=>row._id===item._id?{...row,adminReply:event.target.value}:row))} rows="3"/></label><div className="table-actions"><select className="status-select" value={item.status} onChange={(event)=>setSupportRequests((items)=>items.map((row)=>row._id===item._id?{...row,status:event.target.value}:row))}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select><button onClick={async()=>{try{const updated=await request(`/admin/support/${item._id}`,{method:'PATCH',body:JSON.stringify({status:item.status,adminReply:item.adminReply||''})});setSupportRequests((items)=>items.map((row)=>row._id===updated._id?updated:row));setNotice('Support reply saved.');}catch(e){setError(e.message);}}}>Save response</button></div></article>)}{!supportRequests.length&&<div className="admin-empty">No support requests.</div>}</div></section>}

        {(active === 'content' || active === 'settings') && <section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Website configuration</span><h2>{active==='content'?'Content Management':'Settings'}</h2></div></div><form className="admin-settings-form" onSubmit={saveSettings}><label>About heading<input value={settings.aboutHeading||''} onChange={(event)=>setSettings({...settings,aboutHeading:event.target.value})}/></label><label className="wide">About page text<textarea value={settings.aboutBody||''} onChange={(event)=>setSettings({...settings,aboutBody:event.target.value})} rows="3"/></label><label>Mission<textarea value={settings.mission||''} onChange={(event)=>setSettings({...settings,mission:event.target.value})} rows="2"/></label><label>Vision<textarea value={settings.vision||''} onChange={(event)=>setSettings({...settings,vision:event.target.value})} rows="2"/></label><label>WhatsApp number<input value={settings.contactWhatsApp||''} onChange={(event)=>setSettings({...settings,contactWhatsApp:event.target.value})}/></label><label>Phone number<input value={settings.contactPhone||''} onChange={(event)=>setSettings({...settings,contactPhone:event.target.value})}/></label><label>Email address<input type="email" value={settings.contactEmail||''} onChange={(event)=>setSettings({...settings,contactEmail:event.target.value})}/></label><label>Office address<input value={settings.officeAddress||''} onChange={(event)=>setSettings({...settings,officeAddress:event.target.value})}/></label><label className="wide">Google Maps URL<input type="url" value={settings.officeMapsUrl||''} onChange={(event)=>setSettings({...settings,officeMapsUrl:event.target.value})}/></label><label>Logo image URL<input type="url" value={settings.logoUrl||''} onChange={(event)=>setSettings({...settings,logoUrl:event.target.value})}/></label><label>Homepage banner image URL<input type="url" value={settings.homepageBanner||''} onChange={(event)=>setSettings({...settings,homepageBanner:event.target.value})}/></label><label className="wide">Footer description<textarea value={settings.footerDescription||''} onChange={(event)=>setSettings({...settings,footerDescription:event.target.value})} rows="2"/></label><button className="admin-primary-button" type="submit">Save Website Settings</button></form><p className="admin-muted-note">Contact values are public website details. Never enter passwords or payment secrets here.</p></section>}

        {active === 'reports' && <><section className="admin-stats-grid report-stats">{statCards}</section><section className="admin-panel admin-module"><div className="admin-panel-head"><div><span className="admin-kicker">Downloadable data</span><h2>Reports & Analytics</h2></div><div className="table-actions"><select className="status-select" value={chartPeriod} onChange={(event)=>{setChartPeriod(event.target.value);loadOverview(event.target.value);}}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select><button className="admin-primary-button outline" onClick={exportBookings}><Icon name="download"/>Export Bookings CSV</button></div></div><div className="booking-bars report-bars">{(overview?.days||[]).map((day)=><div className="booking-bar-column" key={day.date}><span>{day.bookings}</span><div><i style={{height:`${Math.max(4,(day.bookings/maxDaily)*100)}%`}}/></div><small>{day.label}</small></div>)}</div><h3>Booking activity</h3>{bookingTable(bookings)}</section></>}
      </main>
    </section>

    {(carEditor || driverEditor || offerEditor || customerHistory || customerDocuments) && <div className="admin-modal-backdrop" onMouseDown={()=>{setCarEditor(null);setDriverEditor(null);setOfferEditor(null);setCustomerHistory(null);setCustomerDocuments(null);}}>
      <section className="admin-modal" onMouseDown={(event)=>event.stopPropagation()}>
        <button className="admin-modal-close" onClick={()=>{setCarEditor(null);setDriverEditor(null);setOfferEditor(null);setCustomerHistory(null);setCustomerDocuments(null);}}>×</button>
        {carEditor && <form className="admin-editor-form" onSubmit={saveCar}><h2>{carEditor.id?'Edit car':'Add a car'}</h2><label>Car name<input required value={carEditor.name} onChange={(event)=>setCarEditor({...carEditor,name:event.target.value})}/></label><label>Model<input value={carEditor.model||''} onChange={(event)=>setCarEditor({...carEditor,model:event.target.value})}/></label><div className="editor-two"><label>Category<select value={carEditor.category} onChange={(event)=>setCarEditor({...carEditor,category:event.target.value})}>{['SUV','EV','Sedan','Hatchback','Luxury'].map((value)=><option key={value}>{value}</option>)}</select></label><label>Fuel type<select value={carEditor.fuelType||'Other'} onChange={(event)=>setCarEditor({...carEditor,fuelType:event.target.value})}>{['Petrol','Diesel','Electric','CNG','Hybrid','Other'].map((value)=><option key={value}>{value}</option>)}</select></label></div><div className="editor-two"><label>Rental price / hour<input type="number" min="1" required value={carEditor.price} onChange={(event)=>setCarEditor({...carEditor,price:event.target.value})}/></label><label>Seats<input type="number" min="1" max="12" required value={carEditor.seats||5} onChange={(event)=>setCarEditor({...carEditor,seats:event.target.value})}/></label></div><label>Image URL<input type="url" required value={carEditor.image} onChange={(event)=>setCarEditor({...carEditor,image:event.target.value})}/></label><label>Upload image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>uploadCarImage(event.target.files?.[0])}/><small>JPG, PNG, WebP · up to 5 MB</small></label><div className="editor-checks"><label><input type="checkbox" checked={carEditor.available} onChange={(event)=>setCarEditor({...carEditor,available:event.target.checked})}/> Available</label><label><input type="checkbox" checked={carEditor.selfDrive} onChange={(event)=>setCarEditor({...carEditor,selfDrive:event.target.checked})}/> Self-drive</label><label><input type="checkbox" checked={carEditor.chauffeur} onChange={(event)=>setCarEditor({...carEditor,chauffeur:event.target.checked})}/> Chauffeur</label></div><button className="admin-primary-button" disabled={saving}>{saving?'Saving…':'Save Car'}</button></form>}
        {driverEditor && <form className="admin-editor-form" onSubmit={saveDriver}><h2>{driverEditor.id?'Edit driver':'Add a driver'}</h2><label>Full name<input required value={driverEditor.name} onChange={(event)=>setDriverEditor({...driverEditor,name:event.target.value})}/></label><label>Phone<input required value={driverEditor.phone} onChange={(event)=>setDriverEditor({...driverEditor,phone:event.target.value})}/></label><label>Email<input type="email" value={driverEditor.email||''} onChange={(event)=>setDriverEditor({...driverEditor,email:event.target.value})}/></label><label>License number<input value={driverEditor.licenseNumber||''} onChange={(event)=>setDriverEditor({...driverEditor,licenseNumber:event.target.value})}/></label><label className="editor-check"><input type="checkbox" checked={driverEditor.available} onChange={(event)=>setDriverEditor({...driverEditor,available:event.target.checked})}/> Available for bookings</label><button className="admin-primary-button">Save Driver</button></form>}
        {offerEditor && <form className="admin-editor-form" onSubmit={saveOffer}><h2>{offerEditor.id?'Edit offer':'Create offer / banner'}</h2><label>Title<input required value={offerEditor.title} onChange={(event)=>setOfferEditor({...offerEditor,title:event.target.value})}/></label><label>Description<textarea value={offerEditor.description||''} onChange={(event)=>setOfferEditor({...offerEditor,description:event.target.value})} rows="3"/></label><label>Promo code<input value={offerEditor.code||''} onChange={(event)=>setOfferEditor({...offerEditor,code:event.target.value})}/></label><label>Choose banner image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>uploadOfferImage(event.target.files?.[0])}/><small>JPG, PNG, or WebP · max 5 MB</small></label>{offerEditor.image&&<img className="admin-banner-preview" src={offerEditor.image} alt="Banner preview"/>}<label className="editor-check"><input type="checkbox" checked={offerEditor.active} onChange={(event)=>setOfferEditor({...offerEditor,active:event.target.checked})}/> Active</label><button className="admin-primary-button" disabled={saving}>{saving?'Uploading…':'Save Offer'}</button></form>}
        {customerHistory && <div className="admin-history"><h2>{customerHistory.customer.name} · Booking History</h2>{customerHistory.bookings.map((booking)=><article key={booking._id}><b>{booking.car?.name||'Car removed'}</b><span>{shortDate(booking.pickupAt)} – {shortDate(booking.dropAt)}</span><span>{booking.status} · {money(booking.totalAmount)}</span></article>)}{!customerHistory.bookings.length&&<div className="admin-empty">No bookings for this customer.</div>}</div>}
        {customerDocuments && <div className="admin-history"><h2>{customerDocuments.customer.name} · Rental documents</h2>{customerDocuments.documents.map((document)=><article className="admin-doc-review" key={document._id}><b>{document.type.replaceAll('_',' ')}</b><span>{document.originalName}</span><span>Status: {document.status}</span>{document.reviewNote&&<span>{document.reviewNote}</span>}<div className="table-actions"><button onClick={()=>openAdminDocument(document._id)}>Open private file</button><button onClick={()=>reviewDocument(document._id,'verified')}>Verify</button><button className="danger-text" onClick={()=>reviewDocument(document._id,'rejected')}>Reject</button></div></article>)}{!customerDocuments.documents.length&&<div className="admin-empty">No rental documents uploaded.</div>}</div>}
      </section>
    </div>}
  </div>;
}

export default AdminDashboard;
