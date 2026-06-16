import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginForm(form) {
  const errors = {};
  if (!form.email.trim()) {
    errors.email = 'Email je obavezan';
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = 'Unesite valjanu email adresu';
  }
  if (!form.password) {
    errors.password = 'Lozinka je obavezna';
  } else if (!form.password.trim()) {
    errors.password = 'Lozinka ne može sadržavati samo razmake';
  }
  return errors;
}

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = location.state?.registered;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (fieldErrors[e.target.name]) {
      setFieldErrors({ ...fieldErrors, [e.target.name]: undefined });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const errors = validateLoginForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    const slowTimer = setTimeout(() => setSlowLoading(true), 3000);
    try {
      await login(form.email.trim(), form.password);
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Greška pri prijavi');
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
          <div className="auth-visual-logo">✈️</div>
          <h1>Planiranje putovanja nikad nije bilo lakše</h1>
          <p>Pratite troškove, organizirajte aktivnosti i uživajte u svakom putovanju bez stresa.</p>
          <div className="auth-visual-dots">
            <span /><span /><span />
          </div>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-logo">✈️ TravelPlan</div>
          <h1 className="auth-title">Dobrodošli nazad</h1>
          <p className="auth-subtitle">Prijavite se i nastavite planiranje</p>

          {justRegistered && !error && (
            <div className="confirm-info-box" style={{ marginBottom: '1rem' }}>
              ✅ Račun je uspješno kreiran. Prijavite se da nastavite.
            </div>
          )}
          {error && <div className="form-error">⚠️ {error}</div>}
          {slowLoading && (
            <div className="confirm-info-box" style={{ marginBottom: '1rem' }}>
              ⏳ Molimo pričekajte da dohvatimo potrebne podatke...
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email adresa</label>
              <input className={`form-input ${fieldErrors.email ? 'input-invalid' : ''}`} type="email" name="email" value={form.email} onChange={handleChange} placeholder="vas@email.com" />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Lozinka</label>
              <input className={`form-input ${fieldErrors.password ? 'input-invalid' : ''}`} type="password" name="password" value={form.password} onChange={handleChange} placeholder="••••••••" />
              {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
            </div>
            <button className="btn btn-primary btn-full" type="submit" disabled={loading} style={{ marginTop: '8px' }}>
              {loading ? '⏳ Prijavljivanje...' : 'Prijava →'}
            </button>
          </form>

          <div className="auth-footer">
            Nemate račun? <Link to="/register">Registrirajte se besplatno</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
