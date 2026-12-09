import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { API } from '../../services/api';
import './Navbar.css';

function Navbar({ category, setCategory }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [loggedInUser, setLoggedInUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user')) || null; } catch { return null; }
  });
  const [form, setForm] = useState({ name: '', phone: '', city: '', email: '', password: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then((settings) => setLogoUrl(settings.logoUrl || '')).catch(() => {}); }, []);

  const openAuth = (login) => { setIsLogin(login); setMessage(''); setShowModal(false); setMobileMenuOpen(false); navigate(login ? '/login' : '/register'); };
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isLogin && form.password !== form.confirmPassword) return setMessage('Passwords do not match.');
    setSubmitting(true); setMessage('');
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      const response = await fetch(`${API}/auth/${isLogin ? 'login' : 'register'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Request failed.');
      if (isLogin) {
        localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user));
        setLoggedInUser(data.user); setShowModal(false);
      } else {
        setIsLogin(true); setMessage('Account created. Please sign in.'); setForm({ ...form, password: '', confirmPassword: '' });
      }
    } catch (error) { setMessage(error.message); } finally { setSubmitting(false); }
  };

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) { setLoggedInUser(null); return; }
    fetch(`${API}/account/profile`, { headers: { Authorization: `Bearer ${token}` } }).then(async (response) => {
      if (!response.ok) throw new Error('Session ended');
      const profile = await response.json();
      const user = { ...profile, isAdmin: Boolean(profile.isAdmin) };
      setLoggedInUser(user);
      const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
      storage.setItem('user', JSON.stringify(user));
    }).catch(() => { localStorage.removeItem('token'); localStorage.removeItem('user'); sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); setLoggedInUser(null); });
  }, [location.pathname]);

  useEffect(() => {
    const updateProfile = (event) => {
      if (event.detail) setLoggedInUser((current) => ({ ...current, ...event.detail }));
    };
    window.addEventListener('drivexpress:profile-updated', updateProfile);
    return () => window.removeEventListener('drivexpress:profile-updated', updateProfile);
  }, []);

  const logout = async () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    try { if (token) await fetch(`${API}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); } catch { /* Clear this browser session when the server cannot be reached. */ }
    localStorage.removeItem('token'); localStorage.removeItem('user'); sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); setLoggedInUser(null); setProfileOpen(false); navigate('/');
  };

  return <>
    <nav className={`navbar${mobileMenuOpen ? ' mobile-menu-open' : ''}`}>
      <Link className="logo" to="/" aria-label="DriveXpress home"><img src={logoUrl || '/drivexpress-speed-logo.png'} alt="DriveXpress" /></Link>
      <button className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="primary-navigation" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{mobileMenuOpen ? <path d="m6 6 12 12M18 6 6 18"/> : <path d="M4 6h16M4 12h16M4 18h16"/>}</svg>
      </button>
      <div className="primary-links" id="primary-navigation">
        <Link className={location.pathname === '/' ? 'nav-link active' : 'nav-link'} to="/" onClick={() => setMobileMenuOpen(false)}>Home</Link>
        <Link className={location.pathname === '/about' ? 'nav-link active' : 'nav-link'} to="/about" onClick={() => setMobileMenuOpen(false)}>About Us</Link>
        <div className="category-nav" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setCategoryOpen(false); }}>
          <button className={`nav-link category-trigger${categoryOpen ? ' open' : ''}`} type="button" aria-expanded={categoryOpen} aria-haspopup="true" onClick={() => setCategoryOpen(!categoryOpen)}>
            Car Category <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
          </button>
          {categoryOpen && <div className="category-menu">
            {[
              { label: 'All Cars', value: 'All', icon: 'grid' },
              { label: 'SUV', value: 'SUV', icon: 'car' },
              { label: 'EV', value: 'EV', icon: 'bolt' },
              { label: 'Sedan', value: 'Sedan', icon: 'car' },
              { label: 'Hatchback', value: 'Hatchback', icon: 'car' },
            ].map((item) => <button key={item.value} className={category === item.value ? 'selected' : ''} type="button" onClick={() => { setCategory(item.value); setCategoryOpen(false); setMobileMenuOpen(false); navigate('/'); }}>
              {item.icon === 'grid' ? <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg> : item.icon === 'bolt' ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-13h-7l1-7Z"/></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15v-3l2-5h12l4 5v3h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3Z"/><path d="M5 7 7 4h9l2 3M4 12h16"/></svg>}
              <span>{item.label}</span>
            </button>)}
          </div>}
        </div>
        <Link className={location.pathname === '/contact' ? 'nav-link active' : 'nav-link'} to="/contact" onClick={() => setMobileMenuOpen(false)}>Contact Us</Link>
      </div>
      <div className="nav-buttons">
        {loggedInUser ? <div className="profile-menu-wrap">
          <button className="profile-menu-trigger" type="button" aria-expanded={profileOpen} onClick={()=>setProfileOpen(!profileOpen)}>
            {loggedInUser.profilePicture?<img src={loggedInUser.profilePicture} alt=""/>:<span className="profile-avatar-fallback">{(loggedInUser.name||'C').slice(0,1).toUpperCase()}</span>}
            <span><b>{loggedInUser.name}</b><small>{loggedInUser.email}</small></span><i>⌄</i>
          </button>
          {profileOpen&&<div className="profile-menu-dropdown">
            <Link to="/account/profile" onClick={()=>setProfileOpen(false)}>My Profile</Link><Link to="/account/bookings" onClick={()=>setProfileOpen(false)}>My Bookings</Link><Link to="/account/wishlist" onClick={()=>setProfileOpen(false)}>Wishlist</Link><Link to="/account/payments" onClick={()=>setProfileOpen(false)}>Payments & Transactions</Link><Link to="/account/documents" onClick={()=>setProfileOpen(false)}>My Documents</Link><Link to="/account/addresses" onClick={()=>setProfileOpen(false)}>Saved Addresses</Link><Link to="/account/notifications" onClick={()=>setProfileOpen(false)}>Notifications</Link><Link to="/account/support" onClick={()=>setProfileOpen(false)}>Help & Support</Link><Link to="/account/settings" onClick={()=>setProfileOpen(false)}>Account Settings</Link><button onClick={logout}>Sign out</button>
          </div>}
        </div> : <><button className="btn login-btn" onClick={() => openAuth(true)}>Login</button><button className="btn register-btn" onClick={() => openAuth(false)}>Create account</button></>}
      </div>
    </nav>
    {showModal && <div className="modal-overlay" onMouseDown={() => setShowModal(false)}>
      <div className="modal-box" onMouseDown={(e) => e.stopPropagation()}>
        <button className="auth-close" onClick={() => setShowModal(false)}>×</button>
        <span className="auth-kicker">{isLogin ? 'Welcome back' : 'Join DriveXpress'}</span>
        <h2>{isLogin ? 'Login to continue' : 'Create your account'}</h2>
        <form onSubmit={handleSubmit}>
          {!isLogin && <><input name="name" value={form.name} onChange={update} placeholder="Full name" required /><input name="phone" value={form.phone} onChange={update} placeholder="Phone number" required /><input name="city" value={form.city} onChange={update} placeholder="City" required /></>}
          <input name="email" type="email" value={form.email} onChange={update} placeholder="Email address" required />
          <input name="password" type="password" minLength="6" value={form.password} onChange={update} placeholder="Password" required />
          {!isLogin && <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} placeholder="Confirm password" required />}
          {message && <p className="auth-message">{message}</p>}
          <button disabled={submitting} type="submit" className="submit-btn">{submitting ? 'Please wait...' : isLogin ? 'Login' : 'Create account'}</button>
        </form>
        <button className="auth-toggle" onClick={() => { setIsLogin(!isLogin); setMessage(''); }}>{isLogin ? 'New here? Create an account' : 'Already registered? Login'}</button>
      </div>
    </div>}
  </>;
}

export default Navbar;
