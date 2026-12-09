import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../../services/api';
import { contactDetails } from '../config/contact';
import './Footer.css';

const categories = ['SUV', 'EV', 'Sedan', 'Hatchback'];

function Footer({ onSelectCategory }) {
  const [settings, setSettings] = useState({});
  useEffect(() => { fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then(setSettings).catch(() => {}); }, []);
  const phone = settings.contactPhone || contactDetails.phone;
  const email = settings.contactEmail || contactDetails.email;
  const whatsapp = settings.contactWhatsApp || contactDetails.whatsapp;
  const address = settings.officeAddress || contactDetails.address;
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
        <Link to="/admin/login">Admin Portal</Link>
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
        <a className="footer-contact-link" href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>
        <a className="footer-contact-link" href={`mailto:${email}`}>{email}</a>
        {whatsapp && <a className="footer-contact-link" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp: {whatsapp}</a>}
        <p className="footer-contact-address">{address}</p>
      </section>
    </div>

    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} DriveXpress. All rights reserved.</span>
      <Link to="/">Back to top ↑</Link>
    </div>
  </footer>;
}

export default Footer;
