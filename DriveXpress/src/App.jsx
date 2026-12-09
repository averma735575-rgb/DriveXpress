import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './shared/components/Navbar';
import CarCard from './features/cars/components/CarCard';
import BookingModal from './features/cars/components/BookingModal';
import AdminDashboard from './features/admin/pages/AdminDashboard';
import ClientLogin from './features/auth/pages/ClientLogin';
import ClientRegister from './features/auth/pages/ClientRegister';
import Recovery from './features/auth/pages/Recovery';
import Account from './features/account/pages/Account';
import About from './features/content/pages/About';
import Contact from './features/content/pages/Contact';
import Footer from './shared/components/Footer';
import { API } from './services/api';
import './App.css';

function Home({ search, setSearch, category, sortLow, setSortLow }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [carsError, setCarsError] = useState('');
  const [selectedCar, setSelectedCar] = useState(null);
  const [searchDraft, setSearchDraft] = useState(search);
  const [homepageBanner, setHomepageBanner] = useState('');
  const [offers, setOffers] = useState([]);
  const [heroSaved, setHeroSaved] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadCars() {
      try {
        const response = await fetch(`${API}/cars`);
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.message || 'Unable to load cars. Please try again.');
        if (!Array.isArray(data)) throw new Error('The server returned an invalid car list.');
        if (!ignore) {
          setCars(data);
          setCarsError('');
        }
      } catch (error) {
        if (!ignore) setCarsError(error.message || 'Unable to load cars. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadCars();
    return () => { ignore = true; };
  }, []);
  useEffect(() => {
    fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then((settings) => setHomepageBanner(settings?.homepageBanner || '')).catch(() => {});
    fetch(`${API}/offers`).then((response) => response.ok ? response.json() : []).then((data) => setOffers(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);
  useEffect(() => { setSearchDraft(search); }, [search]);

  const filteredCars = useMemo(() => (Array.isArray(cars) ? cars : [])
    .filter((car) => car.name.toLowerCase().includes(search.toLowerCase()))
    .filter((car) => category === 'All' || car.category === category)
    .sort((a, b) => sortLow ? a.price - b.price : 0), [cars, search, category, sortLow]);

  const shareVehicle = async () => {
    const shareData = { title: 'DriveXpress', text: 'Explore premium rides on DriveXpress.', url: window.location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await navigator.clipboard.writeText(window.location.href);
    } catch {}
  };

  return <>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">Your journey. Your rules.</span>
        <h1>Drive your way.<br />On your<br className="hero-mobile-break" /> terms.</h1>
        <p>Premium self-drive and chauffeur rides at transparent hourly prices.</p>
        <div className="hero-actions">
          <a className="hero-primary" href="#car-fleet">Explore Cars <span aria-hidden="true">→</span></a>
          <a className="hero-secondary" href="/about">How it works</a>
        </div>
      </div>
      <div className="hero-visual">
        <div className="hero-visual-actions" aria-label="Vehicle actions">
          <button type="button" aria-label="Share vehicle" onClick={shareVehicle}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M5 10v9h14v-9"/></svg>
          </button>
          <button className={heroSaved ? 'saved' : ''} type="button" aria-label={heroSaved ? 'Remove featured vehicle from saved items' : 'Save featured vehicle'} onClick={() => setHeroSaved(!heroSaved)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v16l-7-4-7 4V5a1.5 1.5 0 0 1 1.5-1.5Z"/></svg>
          </button>
        </div>
        <img src={homepageBanner || '/about-hero.webp'} alt="Premium SUV ready for a DriveXpress journey" />
      </div>
    </section>
    {offers.length > 0 && <section className="home-offers" aria-label="Current offers">{offers.map((offer) => <article className="home-offer" key={offer._id}>{offer.image && <img src={offer.image} alt=""/>}<div><span>DriveXpress offer</span><h2>{offer.title}</h2>{offer.description && <p>{offer.description}</p>}{offer.code && <code>{offer.code}</code>}</div></article>)}</section>}
    <section className="catalog" id="car-fleet">
      <form className="listing-toolbar" onSubmit={(event) => { event.preventDefault(); setSearch(searchDraft.trim()); }}>
        <label className="listing-search">
          <input aria-label="Search by car name" value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Search by car name..." />
          <button type="submit" aria-label="Search cars"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg></button>
        </label>
        <button className={sortLow ? 'sort-button active' : 'sort-button'} type="button" onClick={() => setSortLow(!sortLow)}>Price ↑</button>
      </form>
      {loading ? <div className="empty">Loading cars...</div> :
        carsError ? <div className="empty" role="alert">{carsError}</div> :
        <div className="car-grid">{filteredCars.map((car) => <CarCard key={car._id} car={car} onBook={setSelectedCar} />)}</div>}
      {!loading && !carsError && !filteredCars.length && <div className="empty">No matching cars found.</div>}
    </section>
    {selectedCar && <BookingModal car={selectedCar} onClose={() => setSelectedCar(null)} />}
  </>;
}

function App() {
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortLow, setSortLow] = useState(false);

  useEffect(() => {
    const anchor = location.hash.slice(1);
    if (anchor) requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }));
  }, [location.pathname, location.hash]);

  if (['/login','/register','/forgot-password','/forgot-email'].includes(location.pathname)) return <Routes>
    <Route path="/login" element={<ClientLogin />} />
    <Route path="/register" element={<ClientRegister />} />
    <Route path="/forgot-password" element={<Recovery />} />
    <Route path="/forgot-email" element={<Recovery kind="email" />} />
  </Routes>;

  if (location.pathname.startsWith('/admin')) return <Routes>
    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="/admin/login" element={<ClientLogin />} />
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="*" element={<Navigate to="/admin/login" replace />} />
  </Routes>;

  return <div className="app-shell">
    <Navbar category={category} setCategory={setCategory} />
    <Routes>
      <Route path="/" element={<Home search={search} setSearch={setSearch} category={category} sortLow={sortLow} setSortLow={setSortLow} />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/login" element={<ClientLogin />} />
      <Route path="/register" element={<ClientRegister />} />
      <Route path="/forgot-password" element={<Recovery />} />
      <Route path="/forgot-email" element={<Recovery kind="email" />} />
      <Route path="/account/:section" element={<Account />} />
      <Route path="/account" element={<Navigate to="/account/profile" replace />} />
    </Routes>
    <Footer onSelectCategory={(selectedCategory) => { setCategory(selectedCategory); setSearch(''); }} />
  </div>;
}

export default App;
