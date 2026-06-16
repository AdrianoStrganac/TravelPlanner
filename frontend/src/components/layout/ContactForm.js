import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function ContactForm() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    // Placeholder - simulira slanje
    setTimeout(() => {
      setSubmitted(true);
      setLoading(false);
      setForm({ ...form, subject: '', message: '' });
      setTimeout(() => setSubmitted(false), 5000);
    }, 800);
  };

  return (
    <section className="contact-section">
      <div className="contact-content">
        <div className="contact-left">
          <div className="contact-badge">💬 Imaš pitanje?</div>
          <h2 className="contact-title">
            Tu smo za <span>tebe</span>
          </h2>
          <p className="contact-desc">
            Imaš prijedlog za novu destinaciju? Trebaš pomoć s aplikacijom?
            Pošalji nam poruku — javit ćemo se u najkraćem mogućem roku.
          </p>
          <div className="contact-info">
            <div className="contact-info-item">
              <span className="contact-info-icon">📧</span>
              <div>
                <div className="contact-info-label">Email</div>
                <div className="contact-info-value">podrska@travelplanner.hr</div>
              </div>
            </div>
            <div className="contact-info-item">
              <span className="contact-info-icon">⏱️</span>
              <div>
                <div className="contact-info-label">Odgovor unutar</div>
                <div className="contact-info-value">24 sata</div>
              </div>
            </div>
            <div className="contact-info-item">
              <span className="contact-info-icon">🌍</span>
              <div>
                <div className="contact-info-label">Lokacija</div>
                <div className="contact-info-value">Osijek, Hrvatska</div>
              </div>
            </div>
          </div>
        </div>

        <div className="contact-right">
          <div className="contact-form-card">
            {submitted ? (
              <div className="contact-success">
                <div className="contact-success-icon">✅</div>
                <h3>Hvala na poruci!</h3>
                <p>Javit ćemo ti se u najkraćem roku.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Ime</label>
                    <input className="form-input" name="name" value={form.name} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" name="email" value={form.email} onChange={handleChange} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tema</label>
                  <select className="form-select" name="subject" value={form.subject} onChange={handleChange} required>
                    <option value="">Odaberi temu...</option>
                    <option value="bug">🐛 Prijavi grešku</option>
                    <option value="feature">💡 Prijedlog nove funkcije</option>
                    <option value="destination">🗺️ Predloži destinaciju</option>
                    <option value="support">❓ Općenita podrška</option>
                    <option value="other">📝 Ostalo</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Poruka</label>
                  <textarea
                    className="form-input"
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Napiši nam svoju poruku..."
                    rows={5}
                    required
                    style={{ resize: 'vertical', minHeight: 100, fontFamily: 'inherit' }}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                  {loading ? '⏳ Slanje...' : '📨 Pošalji poruku'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}