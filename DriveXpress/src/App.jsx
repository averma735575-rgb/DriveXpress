import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './shared/components/Navbar';
import CarCard from './features/cars/components/CarCard';
import BookingModal from './features/cars/components/BookingModal';
import AdminDashboard from './features/admin/pages/AdminDashboard';
import AdminLogin from './features/admin/pages/AdminLogin';
import ClientLogin from './features/auth/pages/ClientLogin';
import ClientRegister from './features/auth/pages/ClientRegister';
import Recovery from './features/auth/pages/Recovery';
import Account from './features/account/pages/Account';
import About from './features/content/pages/About';
import Contact from './features/content/pages/Contact';
import Footer from './shared/components/Footer';
import './App.css';

const API = 'http://localhost:5000/api';

function Home({ search, setSearch, category, sortLow, setSortLow }) {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCar, setSelectedCar] = useState(null);
  const [searchDraft, setSearchDraft] = useState(search);
  const [homepageBanner, setHomepageBanner] = useState('');
  const [offers, setOffers] = useState([]);

  const fetchCars = async () => {
    try {
      const response = await fetch(`${API}/cars`);
      setCars(await response.json());
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchCars(); }, []);
  useEffect(() => {
    fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then((settings) => setHomepageBanner(settings.homepageBanner || '')).catch(() => {});
    fetch(`${API}/offers`).then((response) => response.ok ? response.json() : []).then(setOffers).catch(() => {});
  }, []);
  useEffect(() => { setSearchDraft(search); }, [search]);

  const filteredCars = useMemo(() => cars
    .filter((car) => car.name.toLowerCase().includes(search.toLowerCase()))
    .filter((car) => category === 'All' || car.category === category)
    .sort((a, b) => sortLow ? a.price - b.price : 0), [cars, search, category, sortLow]);

  return <>
    <section className="hero" style={homepageBanner ? { backgroundImage: `linear-gradient(90deg, rgba(247,248,244,.92), rgba(247,248,244,.56)), url("${homepageBanner.replaceAll('"', '')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      <span className="eyebrow">Safe rides. Simple prices.</span>
      <h1>Apni pasand ki car,<br />apne schedule par.</h1>
      <p>Hourly self-drive aur chauffeur rides — no hidden charges.</p>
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
      {loading ? <div className="empty">Cars load ho rahi hain...</div> :
        <div className="car-grid">{filteredCars.map((car) => <CarCard key={car._id} car={car} onBook={setSelectedCar} />)}</div>}
      {!loading && !filteredCars.length && <div className="empty">Koi matching car nahi mili.</div>}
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
    <Route path="/admin/login" element={<AdminLogin />} />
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
