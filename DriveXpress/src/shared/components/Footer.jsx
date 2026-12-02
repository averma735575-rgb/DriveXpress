import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../../services/api';
import './Footer.css';

const categories = ['SUV', 'EV', 'Sedan', 'Hatchback'];

function Footer({ onSelectCategory }) {
  const [settings, setSettings] = useState({});
  useEffect(() => { fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then(setSettings).catch(() => {}); }, []);
  return <footer className="site-footer">
    <div className="footer-main">
      <section className="footer-brand" id="about-us">
        <Link className="footer-wordmark" to="/" aria-label="DriveXpress home">
          <img src="/drivexpress-footer-logo.png" alt="DriveXpress" />
        </Link>
        <p>{settings.footerDescription || 'Find, compare, and book your perfect ride. Enjoy transparent prices and a smooth rental experience.'}</p>
      </section>

      <nav className="footer-column" aria-label="Quick links">
        <h2>Quick links</h2>
        <Link to="/">Home</Link>
        <Link to="/about">About Us</Link>
        <Link to="/contact">Contact Us</Link>
        <Link to="/">Browse cars</Link>
        <Link to="/admin/dashboard">Admin dashboard</Link>
      </nav>

      <nav className="footer-column" aria-label="Car categories">
        <h2>Car categories</h2>
        {categories.map((category) => <Link key={category} to="/" onClick={() => onSelectCategory(category)}>{category}</Link>)}
      </nav>

      <section className="footer-column footer-support">
        <h2>Support</h2>
        <p>Need help choosing? Browse the fleet to compare cars and hourly rates.</p>
        <Link to="/">Explore available cars</Link>
      </section>

      <section className="footer-column footer-locations" id="contact-us">
        <h2>Contact</h2>
        <p className="footer-contact-label">Service locations</p>
        {['Ayodhya', 'Gorakhpur', 'Lucknow'].map((city) => <span className="footer-location" key={city}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
          {city}
        </span>)}
      </section>
    </div>

    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} DriveXpress. All rights reserved.</span>
      <Link to="/">Back to top ↑</Link>
    </div>
  </footer>;
}

export default Footer;
