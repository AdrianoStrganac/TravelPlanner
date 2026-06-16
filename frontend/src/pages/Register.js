import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{6,20}$/;

function validateRegisterForm(form) {
  const errors = {};
  if (!form.name.trim()) {
    errors.name = 'Ime i prezime su obavezni';
  } else if (form.name.trim().length < 2) {
    errors.name = 'Ime mora imati najmanje 2 znaka';
  }

  if (!form.email.trim()) {
    errors.email = 'Email je obavezan';
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = 'Unesite valjanu email adresu';
  }

  if (!form.phone.trim()) {
    errors.phone = 'Broj telefona je obavezan';
  } else if (!PHONE_REGEX.test(form.phone.trim())) {
    errors.phone = 'Unesite valjani broj telefona (npr. +385 91 234 5678)';
  }

  if (!form.address.trim()) {
    errors.address = 'Adresa je obavezna';
  } else if (form.address.trim().length < 5) {
    errors.address = 'Unesite potpunu adresu';
  }

  if (!form.password) {
    errors.password = 'Lozinka je obavezna';
  } else if (form.password.length < 6) {
    errors.password = 'Lozinka mora imati najmanje 6 znakova';
  }

  if (!form.confirm) {
    errors.confirm = 'Potvrda lozinke je obavezna';
  } else if (form.password && form.password !== form.confirm) {
    errors.confirm = 'Lozinke se ne podudaraju';
  }

  return errors;
}

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (fieldErrors[e.target.name]) {
      setFieldErrors({ ...fieldErrors, [e.target.name]: undefined });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const errors = validateRegisterForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    const slowTimer = setTimeout(() => setSlowLoading(true), 3000);
    try {
      await register(form.name.trim(), form.email.trim(), form.password, form.phone.trim(), form.address.trim());
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setError(err.response?.data?.message || 'Greška pri registraciji');
    } finally {
      clearTimeout(slowTimer);
      setSlowLoading(false);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-bg" />
        <div className="auth-visual-content">
          <div className="auth-visual-logo">🌍</div>
          <h1>Vaša sljedeća avantura počinje ovdje</h1>
          <p>Kreirajte besplatni račun i počnite organizirati savršena putovanja.</p>
          <div className="auth-visual-dots">
            <span /><span /><span />
          </div>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-logo">✈️ TravelPlan</div>
          <h1 className="auth-title">Kreirajte račun</h1>
          <p className="auth-subtitle">Besplatno, brzo, bez komplikacija</p>

          {error && <div className="form-error">⚠️ {error}</div>}
          {slowLoading && (
            <div className="confirm-info-box" style={{ marginBottom: '1rem' }}>
              ⏳ Molimo pričekajte da dohvatimo potrebne podatke...
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Ime i prezime</label>
              <input className={`form-input ${fieldErrors.name ? 'input-invalid' : ''}`} type="text" name="name" value={form.name} onChange={handleChange} placeholder="Ivan Kovač" />
              {fieldErrors.name && <div className="field-error">{fieldErrors.name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Email adresa</label>
              <input className={`form-input ${fieldErrors.email ? 'input-invalid' : ''}`} type="email" name="email" value={form.email} onChange={handleChange} placeholder="vas@email.com" />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Broj telefona</label>
              <input className={`form-input ${fieldErrors.phone ? 'input-invalid' : ''}`} type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+385 91 234 5678" />
              {fieldErrors.phone && <div className="field-error">{fieldErrors.phone}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Adresa</label>
              <input className={`form-input ${fieldErrors.address ? 'input-invalid' : ''}`} type="text" name="address" value={form.address} onChange={handleChange} placeholder="Ulica i broj, grad" />
              {fieldErrors.address && <div className="field-error">{fieldErrors.address}</div>}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Lozinka</label>
                <input className={`form-input ${fieldErrors.password ? 'input-invalid' : ''}`} type="password" name="password" value={form.password} onChange={handleChange} placeholder="••••••••" />
                {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Potvrda</label>
                <input className={`form-input ${fieldErrors.confirm ? 'input-invalid' : ''}`} type="password" name="confirm" value={form.confirm} onChange={handleChange} placeholder="••••••••" />
                {fieldErrors.confirm && <div className="field-error">{fieldErrors.confirm}</div>}
              </div>
            </div>
            <button className="btn btn-primary btn-full" type="submit" disabled={loading} style={{ marginTop: '8px' }}>
              {loading ? '⏳ Registriranje...' : 'Registriraj se →'}
            </button>
          </form>

          <div className="auth-footer">
            Već imate račun? <Link to="/login">Prijavite se</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
