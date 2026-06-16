import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{6,20}$/;

function validateProfileForm(form) {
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
    errors.phone = 'Unesite valjani broj telefona';
  }
  if (!form.address.trim()) {
    errors.address = 'Adresa je obavezna';
  } else if (form.address.trim().length < 5) {
    errors.address = 'Unesite potpunu adresu';
  }
  return errors;
}

function validatePasswordForm(form) {
  const errors = {};
  if (!form.currentPassword) errors.currentPassword = 'Trenutna lozinka je obavezna';
  if (!form.newPassword) {
    errors.newPassword = 'Nova lozinka je obavezna';
  } else if (form.newPassword.length < 6) {
    errors.newPassword = 'Nova lozinka mora imati najmanje 6 znakova';
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Potvrda lozinke je obavezna';
  } else if (form.newPassword && form.newPassword !== form.confirmPassword) {
    errors.confirmPassword = 'Lozinke se ne podudaraju';
  }
  return errors;
}

export default function EditProfileModal({ onClose }) {
  const { user, updateProfile, changePassword } = useAuth();
  const [tab, setTab] = useState('profile'); // 'profile' | 'password'

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwFieldErrors, setPwFieldErrors] = useState({});
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (fieldErrors[e.target.name]) setFieldErrors({ ...fieldErrors, [e.target.name]: undefined });
  };

  const handlePwChange = (e) => {
    setPwForm({ ...pwForm, [e.target.name]: e.target.value });
    if (pwFieldErrors[e.target.name]) setPwFieldErrors({ ...pwFieldErrors, [e.target.name]: undefined });
  };

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const errors = validateProfileForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim()
      });
      setSuccess('Podaci uspješno spremljeni');
    } catch (err) {
      setError(err.response?.data?.message || 'Greška pri spremanju podataka');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    const errors = validatePasswordForm(pwForm);
    setPwFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setPwLoading(true);
    try {
      await changePassword(pwForm.currentPassword, pwForm.newPassword);
      setPwSuccess('Lozinka uspješno promijenjena');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Greška pri promjeni lozinke');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">✏️ Uredi račun</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="tabs" style={{ marginBottom: 16 }}>
          <button className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>👤 Podaci</button>
          <button className={`tab-btn ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>🔒 Lozinka</button>
        </div>

        {tab === 'profile' && (
          <form onSubmit={handleSubmitProfile}>
            {error && <div className="form-error">⚠️ {error}</div>}
            {success && <div className="confirm-info-box" style={{ marginBottom: '1rem' }}>✅ {success}</div>}

            <div className="form-group">
              <label className="form-label">Ime i prezime</label>
              <input className={`form-input ${fieldErrors.name ? 'input-invalid' : ''}`} name="name" value={form.name} onChange={handleChange} />
              {fieldErrors.name && <div className="field-error">{fieldErrors.name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Email adresa</label>
              <input className={`form-input ${fieldErrors.email ? 'input-invalid' : ''}`} type="email" name="email" value={form.email} onChange={handleChange} />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Broj telefona</label>
              <input className={`form-input ${fieldErrors.phone ? 'input-invalid' : ''}`} type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+385 91 234 5678" />
              {fieldErrors.phone && <div className="field-error">{fieldErrors.phone}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Adresa</label>
              <input className={`form-input ${fieldErrors.address ? 'input-invalid' : ''}`} name="address" value={form.address} onChange={handleChange} placeholder="Ulica i broj, grad" />
              {fieldErrors.address && <div className="field-error">{fieldErrors.address}</div>}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={onClose}>Zatvori</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? '⏳ Spremanje...' : 'Spremi promjene'}
              </button>
            </div>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={handleSubmitPassword}>
            {pwError && <div className="form-error">⚠️ {pwError}</div>}
            {pwSuccess && <div className="confirm-info-box" style={{ marginBottom: '1rem' }}>✅ {pwSuccess}</div>}

            <div className="form-group">
              <label className="form-label">Trenutna lozinka</label>
              <input className={`form-input ${pwFieldErrors.currentPassword ? 'input-invalid' : ''}`} type="password" name="currentPassword" value={pwForm.currentPassword} onChange={handlePwChange} placeholder="••••••••" />
              {pwFieldErrors.currentPassword && <div className="field-error">{pwFieldErrors.currentPassword}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Nova lozinka</label>
              <input className={`form-input ${pwFieldErrors.newPassword ? 'input-invalid' : ''}`} type="password" name="newPassword" value={pwForm.newPassword} onChange={handlePwChange} placeholder="••••••••" />
              {pwFieldErrors.newPassword && <div className="field-error">{pwFieldErrors.newPassword}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Potvrda nove lozinke</label>
              <input className={`form-input ${pwFieldErrors.confirmPassword ? 'input-invalid' : ''}`} type="password" name="confirmPassword" value={pwForm.confirmPassword} onChange={handlePwChange} placeholder="••••••••" />
              {pwFieldErrors.confirmPassword && <div className="field-error">{pwFieldErrors.confirmPassword}</div>}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={onClose}>Zatvori</button>
              <button type="submit" className="btn btn-primary" disabled={pwLoading}>
                {pwLoading ? '⏳ Spremanje...' : 'Promijeni lozinku'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
