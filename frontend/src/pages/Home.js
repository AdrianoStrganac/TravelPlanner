import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { destinationsAPI, tripsAPI } from '../utils/api';
import UserProfileModal from '../components/layout/UserProfileModal';
import TripModal from '../components/trips/TripModal';
import ContactForm from '../components/layout/ContactForm';
import Footer from '../components/layout/Footer';
import InspirationModal from '../components/home/InspirationModal';

const INSPIRATION_CARDS = [
  {
    title: 'Vikend bijeg',
    desc: 'Kratko putovanje za napuniti baterije',
    longDesc: 'Idealne destinacije za 2-3 dana opuštanja. Bliske, lako dostupne i pune ljepote — savršene za bijeg od svakodnevice.',
    icon: '🏖️',
    gradient: 'linear-gradient(135deg, #FF6B6B, #FFE66D)',
    destinations: ['Hvar', 'Dubrovnik', 'Beč', 'Prag', 'Lisabon', 'Amsterdam']
  },
  {
    title: 'Ljetovanje',
    desc: 'Sunce, plaža i opuštanje uz more',
    longDesc: 'Topli krajevi s kristalno čistim morem, predivnim plažama i ljetnim ugođajem koji se pamti cijeli život.',
    icon: '☀️',
    gradient: 'linear-gradient(135deg, #4ECDC4, #44A3F0)',
    destinations: ['Hvar', 'Dubrovnik', 'Santorini', 'Bali', 'Barcelona', 'Cancún']
  },
  {
    title: 'City break',
    desc: 'Kultura, povijest i urbane avanture',
    longDesc: 'Veliki gradovi s bogatom poviješću, vrhunskom gastronomijom, muzejima i pulsirajućim noćnim životom.',
    icon: '🏛️',
    gradient: 'linear-gradient(135deg, #A18CD1, #FBC2EB)',
    destinations: ['Rim', 'Pariz', 'Beč', 'London', 'Amsterdam', 'Prag', 'Lisabon', 'New York']
  },
  {
    title: 'Avantura',
    desc: 'Planine, divljina i adrenalin',
    longDesc: 'Za one koji žele više od običnog putovanja — divlja priroda, sjeverno svjetlo, pustinjske avanture i nezaboravna iskustva.',
    icon: '🏔️',
    gradient: 'linear-gradient(135deg, #667EEA, #764BA2)',
    destinations: ['Reykjavik', 'Marrakech', 'Bali', 'Kyoto', 'Cape Town', 'Sydney']
  }
];

const INSPIRATION_DESTINATIONS = {
  'Vikend bijeg': ['Hvar', 'Dubrovnik', 'Beč', 'Prag', 'Lisabon'],
  'Ljetovanje': ['Hvar', 'Dubrovnik', 'Santorini', 'Bali', 'Barcelona'],
  'City break': ['Rim', 'Pariz', 'Beč', 'London', 'Amsterdam', 'Prag', 'Lisabon'],
  'Avantura': ['Bali', 'Reykjavik', 'Marrakech', 'Cape Town', 'Kyoto']
};

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [showProfile, setShowProfile] = useState(false);
  const [showTripModal, setShowTripModal] = useState(false);
  const [preselectedDest, setPreselectedDest] = useState(null);
  const [showInspiration, setShowInspiration] = useState(null);

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  useEffect(() => {
    Promise.all([destinationsAPI.getAll(), tripsAPI.getAll()])
      .then(([destRes, tripsRes]) => {
        setDestinations(destRes.data);
        setTrips(tripsRes.data);
      })
      .catch(console.error);
  }, []);

  const handleDestClick = (dest) => {
    setPreselectedDest(dest);
    setShowTripModal(true);
  };

  const handleCreateTrip = () => {
    setPreselectedDest(null);
    setShowTripModal(true);
  };

  // Top 8 destinacija — favoriti prvi
  const featuredDestinations = destinations.slice(0, 8);

  // Random 3 za "U trendu"
  const trending = [...destinations].sort(() => Math.random() - 0.5).slice(0, 3);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/home" className="sidebar-logo">
          ✈️ <span>Travel</span> Planner
        </Link>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Izbornik</div>
          <div className="nav-item active">🏠 Početna</div>
          <Link to="/dashboard" className="nav-item">🗺️ Moja putovanja</Link>
          <Link to="/statistike" className="nav-item">📊 Statistike</Link>
          <div style={{ marginTop: '20px' }}>
            <div className="nav-section-label">Putovanja</div>
            {trips.slice(0, 5).map(t => (
              <Link key={t.id} to={`/trips/${t.id}`} className="trip-nav-item">
                <span className="trip-dot" style={{ background: t.color || '#1D9E75' }} />
                {t.name}
              </Link>
            ))}
            {trips.length === 0 && (
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', padding: '6px 12px' }}>
                Još nema putovanja
              </div>
            )}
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
        {/* HERO */}
        <div className="home-hero">
          <div className="home-hero-bg" />
          <div className="home-hero-overlay" />
          <div className="home-hero-content">
            <div className="home-hero-greeting">Pozdrav, {user?.name?.split(' ')[0]} 👋</div>
            <h1 className="home-hero-title">
              Tvoja sljedeća<br />
              <span>avantura počinje</span> ovdje
            </h1>
            <p className="home-hero-desc">
              Otkrij nove destinacije, isplaniraj svaki detalj i prati svoj budžet — sve na jednom mjestu.
            </p>
            <div className="home-hero-actions">
              <button className="btn btn-primary home-cta" onClick={handleCreateTrip}>
                ✨ Osmisli novo putovanje
              </button>
              {trips.length > 0 && (
                <Link to="/dashboard" className="btn btn-outline-light">
                  Moja putovanja →
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="page-body">
          {/* INSPIRACIJA */}
          <section className="home-section">
            <div className="home-section-header">
              <div>
                <div className="home-section-title">💡 Inspiracija</div>
                <div className="home-section-sub">Koja vrsta putovanja te zove?</div>
              </div>
            </div>
            <div className="inspiration-grid">
              {INSPIRATION_CARDS.map(card => (
                <div
                  key={card.title}
                  className="inspiration-card"
                  style={{ background: card.gradient }}
                  onClick={() => setShowInspiration(card)}
                >
                  <div className="inspiration-icon">{card.icon}</div>
                  <div className="inspiration-title">{card.title}</div>
                  <div className="inspiration-desc">{card.desc}</div>
                  <div className="inspiration-card-cta">Otkrij destinacije →</div>
                </div>
              ))}
            </div>
          </section>

          {/* POPULARNE DESTINACIJE */}
          {featuredDestinations.length > 0 && (
            <section className="home-section">
              <div className="home-section-header">
                <div>
                  <div className="home-section-title">🌟 Popularne destinacije</div>
                  <div className="home-section-sub">Klikni na destinaciju da odmah započneš planiranje</div>
                </div>
              </div>
              <div className="home-dest-grid">
                {featuredDestinations.map(dest => (
                  <div
                    key={dest.id}
                    className="home-dest-card"
                    onClick={() => handleDestClick(dest)}
                  >
                    <div className="home-dest-image">
                      <img src={dest.image} alt={dest.name} loading="lazy" />
                      <div className="home-dest-overlay" />
                      {dest.is_favorite ? <div className="home-dest-fav">⭐</div> : null}
                      <div className="home-dest-info">
                        <div className="home-dest-name">{dest.name}</div>
                        <div className="home-dest-country">📍 {dest.country}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TRENDING */}
          {trending.length > 0 && (
            <section className="home-section">
              <div className="home-section-header">
                <div>
                  <div className="home-section-title">🔥 U trendu ovog tjedna</div>
                  <div className="home-section-sub">Najpopularniji izbori među putnicima</div>
                </div>
              </div>
              <div className="trending-grid">
                {trending.map(dest => (
                  <div key={dest.id} className="trending-card" onClick={() => handleDestClick(dest)}>
                    <img src={dest.image} alt={dest.name} loading="lazy" />
                    <div className="trending-overlay" />
                    <div className="trending-content">
                      <div className="trending-name">{dest.name}</div>
                      <div className="trending-meta">
                        <span>🌡️ {dest.avg_temp}°C</span>
                        <span>💱 {dest.currency}</span>
                      </div>
                      <div className="trending-desc">{dest.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

                {/* CONTACT FORM */}
          <ContactForm />

          {/* FINAL CTA */}
          <section className="home-cta-section">
            <div className="home-cta-icon">🌍</div>
            <h2>Spreman za novu avanturu?</h2>
            <p>Kreiraj putovanje u par klikova i organiziraj sve na jednom mjestu</p>
            <button className="btn btn-primary home-cta" onClick={handleCreateTrip}>
              ✨ Osmisli novo putovanje
            </button>
          </section>
        </div>
        {/* ... postojeći sadržaj ... */}
        <Footer />
      </main>



      {showProfile && <UserProfileModal onClose={() => setShowProfile(false)} />}
    
      {showInspiration && (
        <InspirationModal
        inspiration={showInspiration}
        onClose={() => setShowInspiration(null)}
        onSelectDestination={(dest) => {
        setShowInspiration(null);
        setPreselectedDest(dest);
        setShowTripModal(true);
            }}
         />
       )}

       
      {showTripModal && (
        <TripModal
          trip={null}
          initialDestination={preselectedDest}
          onClose={() => { setShowTripModal(false); setPreselectedDest(null); }}
          onSaved={(newTrip) => {
            setShowTripModal(false);
            setPreselectedDest(null);
            if (newTrip?.id) navigate(`/trips/${newTrip.id}`);
            else navigate('/dashboard');
          }}
        />
      )}
    </div>
  );
}