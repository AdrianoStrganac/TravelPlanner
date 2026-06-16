import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tripsAPI } from '../utils/api';
import TripModal from '../components/trips/TripModal';
import ConfirmDeleteTripModal from '../components/trips/ConfirmDeleteTripModal';
import UserProfileModal from '../components/layout/UserProfileModal';
import Footer from '../components/layout/Footer';
import { getTripStatus } from '../utils/tripStatus';

function formatDate(d) {
  return new Date(d).toLocaleDateString('hr-HR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getDuration(start, end) {
  const diff = Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24));
  return diff === 1 ? '1 noć' : `${diff} noći`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Dobro jutro';
  if (h < 18) return 'Dobar dan';
  return 'Dobra večer';
}

// Unsplash slike po ključnim riječima destinacije
const DESTINATION_IMAGES = [
  'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&q=80', // Rim
  'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600&q=80', // Beč
  'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?w=600&q=80', // Venecija
  'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80', // Pariz
  'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=80', // London
  'https://images.unsplash.com/photo-1555993539-1732b0258235?w=600&q=80', // plaža
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600&q=80', // putovanje
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80', // planine
];

function getTripImage(trip, index) {
  // Prvo koristi pravu fotografiju destinacije iz baze (postavljena preko destination_id)
  if (trip.dest_image) return trip.dest_image;

  const dest = (trip.destination || '').toLowerCase();
  if (dest.includes('rim') || dest.includes('roma') || dest.includes('italy') || dest.includes('italij')) return DESTINATION_IMAGES[0];
  if (dest.includes('beč') || dest.includes('wien') || dest.includes('vienna') || dest.includes('austrij')) return DESTINATION_IMAGES[1];
  if (dest.includes('venec') || dest.includes('venice')) return DESTINATION_IMAGES[2];
  if (dest.includes('pariz') || dest.includes('paris') || dest.includes('franc')) return DESTINATION_IMAGES[3];
  if (dest.includes('london') || dest.includes('england') || dest.includes('uk')) return DESTINATION_IMAGES[4];
  if (dest.includes('hvar') || dest.includes('split') || dest.includes('more') || dest.includes('plaž')) return DESTINATION_IMAGES[5];
  return DESTINATION_IMAGES[index % DESTINATION_IMAGES.length];
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [search, setSearch] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [deletingTrip, setDeletingTrip] = useState(null);

  const fetchTrips = async () => {
    try {
      const res = await tripsAPI.getAll();
      setTrips(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTrips(); }, []);

  const openDeleteConfirm = (e, trip) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingTrip(trip);
  };

  const handleDelete = async () => {
    if (!deletingTrip) return;
    await tripsAPI.delete(deletingTrip.id);
    setTrips(trips.filter(t => t.id !== deletingTrip.id));
    setDeletingTrip(null);
  };

  const openEdit = (e, trip) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingTrip(trip);
    setShowModal(true);
  };

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const totalSpent = trips.reduce((s, t) => s + parseFloat(t.totalCost || 0), 0);
  const filtered = trips.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    (t.destination || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app-layout">
      <aside className="sidebar">
          <Link to="/home" className="sidebar-logo">
             ✈️ <span>Travel</span> Planner
          </Link>
       <nav className="sidebar-nav">
    <div className="nav-section-label">Izbornik</div>
      <Link to="/home" className="nav-item">🏠 Početna</Link>
      <div className="nav-item active">🗺️ Moja putovanja</div>
        <Link to="/statistike" className="nav-item">📊 Statistike</Link>
          <div style={{ marginTop: '20px' }}>
            <div className="nav-section-label">Putovanja</div>
            {trips.slice(0, 5).map(t => (
              <Link key={t.id} to={`/trips/${t.id}`} className="trip-nav-item">
                <span className="trip-dot" style={{ background: t.color || '#1D9E75' }} />
                {t.name}
              </Link>
            ))}
          </div>
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-user-clickable" onClick={() => setShowProfile(true)}>
            <div className="user-avatar">{initials(user?.name)}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {/* Hero */}
        <div className="dashboard-hero">
          <div className="dashboard-hero-bg" />
          <div className="dashboard-hero-overlay" />
          <div className="dashboard-hero-content">
            <div className="dashboard-hero-greeting">{getGreeting()}, {user?.name?.split(' ')[0]} 👋</div>
            <div className="dashboard-hero-title">
              Tvoje sljedeće <span>putovanje</span><br />čeka na tebe
            </div>
            <div className="dashboard-hero-meta">
              <div className="dashboard-hero-stat">
                <span>🗺️</span>
                <strong>{trips.length}</strong> putovanje{trips.length !== 1 ? 'a' : ''}
              </div>
              <div className="dashboard-hero-stat">
                <span>💶</span>
                <strong>€{totalSpent.toFixed(0)}</strong> ukupno potrošeno
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="dashboard-toolbar">
          <div className="dashboard-toolbar-left">
            <div className="search-box">
              <span>🔍</span>
              <input
                placeholder="Pretraži putovanja..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => { setEditingTrip(null); setShowModal(true); }}
          >
            + Novo putovanje
          </button>
        </div>

        {/* Content */}
        <div className="page-body">
          {loading ? (
            <div className="loading-screen">
              <div className="loading-spinner" />
              Učitavanje putovanja...
            </div>
          ) : filtered.length === 0 && search ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔍</div>
              <h3>Nema rezultata</h3>
              <p>Nismo pronašli putovanje za "{search}"</p>
            </div>
          ) : trips.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🌍</div>
              <h3>Još nema putovanja</h3>
              <p>Kreirajte svoje prvo putovanje i počnite planirati avanturu!</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                + Kreiraj prvo putovanje
              </button>
            </div>
          ) : (
            <div className="trips-grid">
              {filtered.map((trip, i) => {
                const cost = parseFloat(trip.totalCost || 0);
                const budget = parseFloat(trip.budget || 0);
                const pct = budget > 0 ? Math.min((cost / budget) * 100, 100) : 0;
                const over = budget > 0 && cost > budget;
                const status = getTripStatus(trip);
                return (
                  <Link key={trip.id} to={`/trips/${trip.id}`} className="trip-card">
                    <div className="trip-card-image">
                      <img src={getTripImage(trip, i)} alt={trip.destination || trip.name} loading="lazy" />
                      <div className="trip-card-image-overlay" />
                      <div className="trip-card-image-actions">
                        <button className="trip-card-image-btn" onClick={(e) => openEdit(e, trip)} title="Uredi">✏️</button>
                        <button className="trip-card-image-btn" onClick={(e) => openDeleteConfirm(e, trip)} title="Obriši">🗑️</button>
                      </div>
                      {status && (
                        <div className={`trip-card-status-badge status-${status.type}`}>
                          {status.icon} {status.label}
                        </div>
                      )}
                      {trip.activityCount > 0 && (
                        <div className="trip-card-image-badge">{trip.activityCount} aktivnosti</div>
                      )}
                      {trip.destination && (
                        <div className="trip-card-dest-badge">📍 {trip.destination}</div>
                      )}
                    </div>
                    <div className="trip-card-body">
                      <div className="trip-card-name">{trip.name}</div>
                      <div className="trip-card-dates">
                        📅 {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
                        &nbsp;·&nbsp; {getDuration(trip.start_date, trip.end_date)}
                      </div>
                      {budget > 0 && (
                        <div className="trip-card-budget">
                          <div className="trip-card-budget-label">
                            <span>Budžet</span>
                            <span style={{ color: over ? 'var(--danger)' : 'var(--text-muted)' }}>
                              €{cost.toFixed(0)} / €{budget.toFixed(0)}
                            </span>
                          </div>
                          <div className="trip-card-budget-bar-bg">
                            <div
                              className={`trip-card-budget-bar-fill ${over ? 'over' : ''}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <div className="trip-card-footer">
                        <div>
                          <div className="trip-card-cost">€{cost.toFixed(0)}</div>
                          <div className="trip-card-cost-label">ukupni troškovi</div>
                        </div>
                        <div className="trip-card-pills">
                          {over && <span className="trip-pill" style={{ background: '#FCEBEB', color: 'var(--danger)', borderColor: '#f5c6c6' }}>⚠️ Prekoračenje</span>}
                          {!over && budget > 0 && <span className="trip-pill" style={{ background: 'var(--teal-light)', color: 'var(--teal-dark)', borderColor: '#b8e8d8' }}>✓ U budžetu</span>}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      {/* ... postojeći sadržaj ... */}
        <Footer />
      </main>

      {showModal && (
        <TripModal
          trip={editingTrip}
          onClose={() => { setShowModal(false); setEditingTrip(null); }}
          onSaved={() => { setShowModal(false); setEditingTrip(null); fetchTrips(); }}
        />
      )}

      {showProfile && (
        <UserProfileModal onClose={() => setShowProfile(false)} />
      )}

      {deletingTrip && (
        <ConfirmDeleteTripModal
          trip={deletingTrip}
          onClose={() => setDeletingTrip(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
