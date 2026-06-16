import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../common/ConfirmModal';
import EditProfileModal from './EditProfileModal';

export default function UserProfileModal({ onClose }) {
  const { user, logout } = useAuth();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [confirmAction, setConfirmAction] = useState(null); // 'logout' | 'switch' | null
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal user-profile-modal">
        <div className="modal-header">
          <h2 className="modal-title">Moj profil</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="profile-header">
          <div className="profile-avatar">{initials(user?.name)}</div>
          <div className="profile-name">{user?.name}</div>
          <div className="profile-email">{user?.email}</div>
        </div>

        <div className="profile-info">
          <div className="profile-info-row">
            <div className="profile-info-label">👤 Ime</div>
            <div className="profile-info-value">{user?.name}</div>
          </div>
          <div className="profile-info-row">
            <div className="profile-info-label">📧 Email</div>
            <div className="profile-info-value">{user?.email}</div>
          </div>
          <div className="profile-info-row">
            <div className="profile-info-label">📞 Telefon</div>
            <div className="profile-info-value">{user?.phone || '—'}</div>
          </div>
          <div className="profile-info-row">
            <div className="profile-info-label">🏠 Adresa</div>
            <div className="profile-info-value">{user?.address || '—'}</div>
          </div>
          <div className="profile-info-row">
            <div className="profile-info-label">🔑 ID korisnika</div>
            <div className="profile-info-value">#{user?.id}</div>
          </div>
          <div className="profile-info-row">
            <div className="profile-info-label">🌓 Tamni način</div>
            <button
              className={`btn btn-outline btn-full ${darkMode ? 'active' : ''}`}
              onClick={() => setDarkMode(prev => !prev)}
            >
              {darkMode ? 'Isključi tamni način' : 'Uključi tamni način'}
            </button>
          </div>
        </div>

        <div className="profile-actions">
          <button className="btn btn-primary btn-full" onClick={() => setShowEdit(true)}>
            ✏️ Uredi podatke računa
          </button>
          <button className="btn btn-outline btn-full" onClick={() => setConfirmAction('switch')}>
            🔄 Promijeni račun
          </button>
          <button className="btn btn-danger btn-full" onClick={() => setConfirmAction('logout')}>
            🚪 Odjavi se
          </button>
        </div>
      </div>

      {showEdit && <EditProfileModal onClose={() => setShowEdit(false)} />}

      {confirmAction === 'logout' && (
        <ConfirmModal
          title="Odjava"
          icon="🚪"
          message="Sigurno se želiš odjaviti iz svog računa?"
          confirmLabel="Odjavi se"
          onClose={() => setConfirmAction(null)}
          onConfirm={() => { logout(); setConfirmAction(null); }}
        />
      )}

      {confirmAction === 'switch' && (
        <ConfirmModal
          title="Promjena računa"
          icon="🔄"
          message="Bit ćeš odjavljen i preusmjeren na stranicu za prijavu kako bi se prijavio s drugim računom."
          confirmLabel="Promijeni račun"
          onClose={() => setConfirmAction(null)}
          onConfirm={() => { logout(); setConfirmAction(null); }}
        />
      )}
    </div>
  );
}
