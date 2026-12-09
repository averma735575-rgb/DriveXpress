import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contactDetails } from '../../../shared/config/contact';
import { API } from '../../../services/api';
import './Contact.css';

function ContactIcon({ type }) {
  const icons = {
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-11.2 6.5L4 19l1.1-4.1A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8.5 8.5c.7 3 2.2 4.5 5 5.5l1-1 2 1c-.5 1.5-1.5 2-3 1.5-3.5-1-5.5-3.2-6.5-6-.4-1.4 0-2.5 1.5-3l1 2-1 1Z"/></>,
    phone: <path d="M7 3H4.8A1.8 1.8 0 0 0 3 4.8C3 13.8 10.2 21 19.2 21a1.8 1.8 0 0 0 1.8-1.8V17l-5-2-2 2a14 14 0 0 1-6-6l2-2-3-6Z"/>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{icons[type]}</svg>;
}

function ContactCard({ method }) {
  const content = <>
    <span className={`contact-icon ${method.color}`}><ContactIcon type={method.icon} /></span>
    <span className="contact-card-copy"><strong>{method.title}</strong><small>{method.action}</small><b>{method.value || 'Not configured'}</b></span>
    {method.href && <span className="contact-card-arrow" aria-hidden="true">→</span>}
  </>;

  return method.href
    ? <a className="contact-info-card" href={method.href} target={method.key === 'address' || method.key === 'whatsapp' ? '_blank' : undefined} rel="noreferrer">{content}</a>
    : <div className="contact-info-card unavailable" aria-disabled="true">{content}</div>;
}

function Contact() {
  const [settings, setSettings] = useState({});
  const [showMap, setShowMap] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', subject: '', message: '' });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API}/site-settings`).then((response) => response.ok ? response.json() : {}).then(setSettings).catch(() => {});
  }, []);

  const details = {
    whatsapp: settings.contactWhatsApp || contactDetails.whatsapp,
    phone: settings.contactPhone || contactDetails.phone,
    email: settings.contactEmail || contactDetails.email,
    address: settings.officeAddress || contactDetails.address,
    mapsUrl: settings.officeMapsUrl || contactDetails.mapsUrl,
  };
  const links = {
    whatsapp: details.whatsapp ? `https://wa.me/${details.whatsapp.replace(/\D/g, '')}` : '',
    phone: details.phone ? `tel:${details.phone.replace(/[^+\d]/g, '')}` : '',
    email: details.email ? `mailto:${details.email}` : '',
    maps: details.mapsUrl || (details.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.address)}` : ''),
    mapEmbed: details.address ? `https://maps.google.com/maps?q=${encodeURIComponent(details.address)}&output=embed` : '',
  };
  const contactMethods = [
    { key: 'whatsapp', title: 'WhatsApp', action: 'Chat with us', value: details.whatsapp, href: links.whatsapp, icon: 'chat', color: 'green' },
    { key: 'phone', title: 'Phone Number', action: 'Call us', value: details.phone, href: links.phone, icon: 'phone', color: 'orange' },
    { key: 'email', title: 'Email Address', action: 'Send us an email', value: details.email, href: links.email, icon: 'mail', color: 'blue' },
    { key: 'address', title: 'Office Address', action: 'Get directions', value: details.address, href: links.maps, icon: 'pin', color: 'purple' },
  ];

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ type: '', text: '' });
    try {
      const response = await fetch(`${API}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Your message could not be sent. Please try again.');
      setForm({ fullName: '', email: '', phone: '', subject: '', message: '' });
      setStatus({ type: 'success', text: result.message });
    } catch (error) {
      setStatus({ type: 'error', text: error.message || 'Unable to reach the server. Please try again.' });
    } finally { setSubmitting(false); }
  };

  return <main className="contact-page">
    <section className="contact-hero">
      <div className="contact-hero-content">
        <div className="contact-breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><strong>Contact Us</strong></div>
        <h1>Contact <span>Us</span></h1>
        <h2>We're Here to Help You on Every Journey.</h2>
        <p>Have questions about car rentals, bookings, or our services? Get in touch with our team.</p>
      </div>
    </section>

    <div className="contact-content">
      <section className="contact-methods" aria-label="Contact information">
        {contactMethods.map((method) => <ContactCard key={method.key} method={method} />)}
      </section>

      <div className="contact-main-grid">
        <section className="contact-form-panel">
          <div className="contact-section-title"><span className="contact-eyebrow">Send us a message</span><h2>How can we help?</h2></div>
          <form className="contact-form" onSubmit={submit}>
            <label>Full Name<input name="fullName" value={form.fullName} onChange={update} placeholder="Enter your name" autoComplete="name" maxLength="100" required /></label>
            <label>Email Address<input name="email" type="email" value={form.email} onChange={update} placeholder="Enter your email" autoComplete="email" maxLength="254" required /></label>
            <label>Phone Number<input name="phone" type="tel" value={form.phone} onChange={update} placeholder="Enter your phone number" autoComplete="tel" maxLength="24" pattern="[+0-9() .-]{7,24}" title="Enter a valid phone number." required /></label>
            <label>Subject<select name="subject" value={form.subject} onChange={update} required><option value="" disabled>Select a subject</option><option>Booking enquiry</option><option>Car information</option><option>Payment question</option><option>Feedback</option><option>Other</option></select></label>
            <label className="contact-message-field">Your Message<textarea name="message" value={form.message} onChange={update} placeholder="Type your message here..." rows="5" minLength="10" maxLength="5000" required /></label>
            {status.text && <p className={`contact-status ${status.type}`} role="status">{status.text}</p>}
            <button className="contact-send-button" type="submit" disabled={submitting}>{submitting ? 'Sending...' : 'Send Message'}</button>
          </form>
        </section>

        <section className="contact-location-panel">
          <div className="contact-section-title"><span className="contact-eyebrow">Visit us</span><h2>Our Location</h2></div>
          {showMap && links.mapEmbed
            ? <iframe className="contact-map" title="DriveXpress office location" src={links.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            : <div className="contact-map contact-map-empty"><ContactIcon type="pin"/><p>{details.address ? 'Load this address in Maps to view the location.' : 'Office location has not been configured yet.'}</p>{details.address && <button className="contact-map-load" type="button" onClick={() => setShowMap(true)}>Show Map</button>}</div>}
          <div className="contact-location-footer">
            <p><ContactIcon type="pin"/><span>{details.address || 'Verified office address not configured'}</span></p>
            {links.maps ? <a href={links.maps} target="_blank" rel="noreferrer">Get Directions <span aria-hidden="true">↗</span></a> : <button type="button" disabled>Get Directions</button>}
          </div>
        </section>
      </div>
    </div>
  </main>;
}

export default Contact;
