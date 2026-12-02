import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import CarImage from '../../cars/components/CarImage';
import { API } from '../../../services/api';
import './About.css';

const benefits = [
  { title: 'Flexible rental options', text: 'Choose a car and rental option that suits your plans.', icon: 'calendar' },
  { title: 'Transparent pricing', text: 'See the price clearly before you book.', icon: 'tag' },
  { title: 'Easy online booking', text: 'Find and reserve your car in a few simple steps.', icon: 'search' },
  { title: 'Self-drive or chauffeur', text: 'Travel independently or ride with a chauffeur.', icon: 'steering' },
  { title: 'Multiple car categories', text: 'Explore SUVs, EVs, sedans, and hatchbacks.', icon: 'cars' },
  { title: 'Customer support', text: 'Get help with your booking when you need it.', icon: 'support' },
];

const carCategories = [
  { name: 'SUV', model: 'Hyundai Creta', image: 'https://stimg.cardekho.com/images/cms/carnewsimages/editorimages/65a7bdc888f7b.jpg' },
  { name: 'EV', model: 'Tata Nexon EV', image: 'https://cars.tatamotors.bt/images/Features-M.jpg' },
  { name: 'Sedan', model: 'Honda City', image: 'https://cdn-s3.autocarindia.com/Honda/City/_AAB1926.JPG?w=1200' },
  { name: 'Hatchback', model: 'Hyundai i20', image: '/cars/hyundai-i20.jpeg' },
];

function BenefitIcon({ name }) {
  const paths = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    tag: <><path d="M20 13 13 20 3 10V4h6l11 9Z"/><circle cx="7.5" cy="8" r="1"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M8 10h5M10.5 7.5v5"/></>,
    steering: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3.5 9h5l3.5 3 3.5-3h5"/></>,
    cars: <><path d="M2 15v-3l2-5h12l4 5v3h-2a2 2 0 0 1-4 0H8a2 2 0 0 1-4 0H2Z"/><path d="m5 7 2-3h7l2 3M3 12h17"/></>,
    support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M17 19a5 5 0 0 1-5 3h-2"/></>,
  };
  return <svg className="about-benefit-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

function About() {
  const [settings, setSettings] = useState({});
  useEffect(() => { fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then(setSettings).catch(() => {}); }, []);
  return <main className="about-page">
    <section className="about-hero">
      <div className="about-hero-content">
        <div className="about-breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><strong>About Us</strong></div>
        <p className="about-eyebrow">Your Journey. Your Choice. Your Drive.</p>
        <h1>{settings.aboutHeading || 'About DriveXpress'}</h1>
        <p className="about-hero-copy">A simpler, more flexible way to plan your next drive.</p>
      </div>
    </section>

    <div className="about-content">
      <section className="about-story about-section">
        <div className="about-section-heading">
          <span className="about-eyebrow">The DriveXpress approach</span>
          <h2>Who We Are</h2>
          <p>{settings.aboutBody || 'DriveXpress is a car rental platform designed to make travel simple, convenient, and flexible. Our platform helps customers find and book cars according to their preferences, budget, and schedule, with self-drive and chauffeur-driven rental options.'}</p>
        </div>
        <div className="about-purpose-grid">
          <article className="about-purpose-card">
            <span className="purpose-mark">01</span>
            <h3>Our Mission</h3>
            <p>{settings.mission || 'To make car rentals accessible, convenient, and transparent for every customer.'}</p>
          </article>
          <article className="about-purpose-card purpose-vision">
            <span className="purpose-mark">02</span>
            <h3>Our Vision</h3>
            <p>{settings.vision || 'To become a trusted car rental platform that delivers a seamless travel experience.'}</p>
          </article>
        </div>
      </section>

      <section className="about-section about-benefits-section">
        <div className="about-centered-heading">
          <span className="about-eyebrow">Built around your journey</span>
          <h2>Why Choose DriveXpress?</h2>
        </div>
        <div className="about-benefits-grid">
          {benefits.map((benefit) => <article className="about-benefit-card" key={benefit.title}>
            <div className="about-icon-wrap"><BenefitIcon name={benefit.icon} /></div>
            <h3>{benefit.title}</h3>
            <p>{benefit.text}</p>
          </article>)}
        </div>
      </section>

      <section className="about-section about-categories-section">
        <div className="about-centered-heading">
          <span className="about-eyebrow">Find a ride that fits</span>
          <h2>Our Car Categories</h2>
        </div>
        <div className="about-category-grid">
          {carCategories.map((car) => <article className="about-category-card" key={car.name}>
            <div className="about-category-image"><CarImage src={car.image} alt={car.model} /></div>
            <div className="about-category-label"><span>{car.name}</span><small>{car.model}</small></div>
          </article>)}
        </div>
      </section>

      <section className="about-cta">
        <div><span className="about-eyebrow">Your next drive starts here</span><h2>Ready for Your Next Journey?</h2></div>
        <div className="about-cta-actions">
          <Link className="about-cta-primary" to="/#car-fleet">Explore Cars</Link>
          <Link className="about-cta-secondary" to="/contact">Contact Us</Link>
        </div>
      </section>
    </div>
  </main>;
}

export default About;
