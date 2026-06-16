import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tripsAPI, activitiesAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ActivityModal, { formatDuration } from '../components/activities/ActivityModal';
import CostCharts from '../components/charts/CostCharts';
import CategoryBudgets from '../components/charts/CategoryBudgets';
import ChecklistPanel from '../components/checklists/ChecklistPanel';
import UserProfileModal from '../components/layout/UserProfileModal';
import { exportTripToPDF } from '../utils/pdfExport';
import Footer from '../components/layout/Footer';
import TripMap from '../components/trips/TripMap';
import { getTripStatus } from '../utils/tripStatus';

function formatDate(d) {
  return new Date(d).toLocaleDateString('hr-HR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function groupByDay(activities) {
  const groups = {};
  const withoutDate = [];
  activities.forEach(a => {
    if (!a.date) {
      withoutDate.push(a);
      return;
    }
    const day = a.date.split('T')[0];
    if (!groups[day]) groups[day] = [];
    groups[day].push(a);
  });
  const sorted = Object.entries(groups).sort(([a], [b]) => new Date(a) - new Date(b));
  return { byDay: sorted, withoutDate };
}

const CATEGORY_ICONS = {
  smještaj: '🏨', prijevoz: '🚗', hrana: '🍽️',
  atrakcija: '🎭', kupovina: '🛍️', ostalo: '📌'
};

export default function TripDetails() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const [trip, setTrip] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('plan');
  const [mapVersion, setMapVersion] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [expandedDays, setExpandedDays] = useState(() => {
    // Initialize with empty object, days will default to expanded
    return {};
  });

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const toggleDayExpanded = useCallback((day) => {
    setExpandedDays(prev => ({
      ...prev,
      [day]: prev[day] === false ? true : false
    }));
  }, []);

  const fetchData = async () => {
    try {
      const res = await tripsAPI.getById(id);
      setTrip(res.data);
      setActivities(res.data.activities || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  useEffect(() => {
    if (activeTab === 'mapa') {
      setMapVersion(prev => prev + 1);
    }
  }, [activeTab]);

  const handleDeleteActivity = async (actId) => {
    if (!window.confirm('Obrisati aktivnost?')) return;
    await activitiesAPI.delete(actId);
    setActivities(activities.filter(a => a.id !== actId));
  };

  const totalCost = activities.reduce((s, a) => s + parseFloat(a.price || 0), 0);
  const budget = parseFloat(trip?.budget || 0);
  const budgetPct = budget > 0 ? Math.min((totalCost / budget) * 100, 100) : 0;
  const overBudget = budget > 0 && totalCost > budget;
  const tripDurationDays = trip
    ? Math.max(1, Math.round((new Date(trip.end_date) - new Date(trip.start_date)) / (1000 * 60 * 60 * 24)) + 1)
    : 0;

  if (loading) return <div className="loading-screen">Učitavanje...</div>;
  if (!trip) return <div className="loading-screen">Putovanje nije pronađeno</div>;

  const accommodations = activities.filter(a => a.category === 'smještaj');
  const nonAccommodationActivities = activities.filter(a => a.category !== 'smještaj');
  const { byDay: dayGroups, withoutDate: undatedActivities } = groupByDay(nonAccommodationActivities);

  const mapActivities = activities
    .filter(a => a.location && a.location.toString().trim() !== '')
    .map((activity, index) => ({ ...activity, mapIndex: index }));

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/home" className="sidebar-logo">
          ✈️ <span>Travel</span> Planner
        </Link>
        <nav className="sidebar-nav">
          <Link to="/home" className="nav-item">🏠 Početna</Link>
          <Link to="/dashboard" className="nav-item">← Natrag</Link>
          <div style={{ marginTop: '12px' }}>
            <div className="nav-section-label">Ovo putovanje</div>
            <div className="nav-item active">{trip.name}</div>
          </div>
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-user-clickable" onClick={() => setShowProfile(true)}>
            <div className="user-avatar">{initials(user?.name)}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-header">
          <div>
            <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {trip.name}
              {(() => {
                const status = getTripStatus(trip);
                return status ? (
                  <span className={`trip-status-pill status-${status.type}`}>{status.icon} {status.label}</span>
                ) : null;
              })()}
            </div>
            <div className="page-subtitle">
              {new Date(trip.start_date).toLocaleDateString('hr-HR')} –{' '}
              {new Date(trip.end_date).toLocaleDateString('hr-HR')}
              {trip.destination && ` · ${trip.destination}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => exportTripToPDF(trip, activities)}>
              📄 Export PDF
            </button>
            <button className="btn btn-primary" onClick={() => { setEditingActivity(null); setShowModal(true); }}>
              + Aktivnost
            </button>
          </div>
        </div>

        <div className="page-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Ukupni troškovi</div>
              <div className={`stat-value ${overBudget ? 'warning' : ''}`}>€{totalCost.toFixed(0)}</div>
              {budget > 0 && <div className="stat-sub">od €{budget.toFixed(0)} budžeta</div>}
            </div>
            <div className="stat-card">
              <div className="stat-label">Aktivnosti</div>
              <div className="stat-value">{activities.length}</div>
              <div className="stat-sub">{dayGroups.length} dana</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Prosjek / dan</div>
              <div className="stat-value">€{tripDurationDays > 0 ? (totalCost / tripDurationDays).toFixed(0) : 0}</div>
              <div className="stat-sub">kroz {tripDurationDays} {tripDurationDays === 1 ? 'dan' : 'dana'} putovanja</div>
            </div>
            {budget > 0 && (
              <div className="stat-card">
                <div className="stat-label">Preostalo</div>
                <div className={`stat-value ${overBudget ? 'warning' : 'positive'}`}>
                  {overBudget ? '-' : ''}€{Math.abs(budget - totalCost).toFixed(0)}
                </div>
                <div className="stat-sub">{overBudget ? 'prekoračenje!' : 'slobodno'}</div>
              </div>
            )}
          </div>

          {budget > 0 && (
            <div className="budget-bar-container">
              <div className="budget-bar-labels">
                <span>Iskorišteni budžet</span>
                <span>€{totalCost.toFixed(0)} / €{budget.toFixed(0)}</span>
              </div>
              <div className="budget-bar-track">
                <div className={`budget-bar-fill ${overBudget ? 'over' : ''}`} style={{ width: `${budgetPct}%` }} />
              </div>
            </div>
          )}

          <div className="tabs">
            {['plan', 'troškovi', 'mapa', 'lista'].map(tab => (
              <button key={tab} className={`tab-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab === 'plan' ? '📋 Plan' : tab === 'troškovi' ? '📊 Troškovi' : tab === 'mapa' ? '🗺️ Mapa' : '✅ Lista'}
              </button>
            ))}
          </div>

          {activeTab === 'plan' && (
            activities.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <h3>Još nema aktivnosti</h3>
                <p>Dodajte prvu aktivnost za ovo putovanje</p>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Dodaj aktivnost</button>
              </div>
            ) : (
              <>
                {accommodations.length > 0 && (() => {
                  const isExpanded = expandedDays['accommodations'] !== false;
                  return (
                  <div key="accommodations-group" className="day-group">
                    <div className="day-header">
                      <span>Smještaj</span>
                      <button
                        className="day-toggle-btn"
                        onClick={() => toggleDayExpanded('accommodations')}
                      >
                        {isExpanded ? '▼' : '▶'}
                      </button>
                    </div>
                    {isExpanded && accommodations.map(activity => (
                      <div key={activity.id} className="activity-item accommodation-item">
                        <div className={`activity-icon cat-${activity.category}`}>
                          🏠
                        </div>
                        <div className="activity-info">
                          <div className="activity-name">{activity.name}</div>
                          <div className="activity-meta">
                            {activity.date && <span>📅 {new Date(activity.date).toLocaleDateString('hr-HR', { day: 'numeric', month: 'short' })}</span>}
                            {activity.end_date ? (
                              <span>🕐 {activity.time || '15:00'} → {new Date(activity.end_date).toLocaleDateString('hr-HR', { day: 'numeric', month: 'short' })} {activity.end_time || '11:00'}</span>
                            ) : (
                              activity.time && <span>🕐 {activity.time}</span>
                            )}
                            {activity.location && <span>📍 {activity.location}</span>}
                            <span style={{ textTransform: 'capitalize' }}>{activity.category}</span>
                          </div>
                          {activity.description && (
                            <div style={{ fontSize: '11px', color: 'var(--text-hint)', marginTop: '2px' }}>{activity.description}</div>
                          )}
                        </div>
                        <div className="activity-right">
                          <div className="activity-price">€{parseFloat(activity.price || 0).toFixed(0)}</div>
                          <div className="activity-actions">
                            <button className="btn-icon" onClick={() => { setEditingActivity(activity); setShowModal(true); }}>✏️</button>
                            <button className="btn-icon" onClick={() => handleDeleteActivity(activity.id)}>🗑️</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  );
                })()}

                {dayGroups.map(([day, acts]) => {
                  const isExpanded = expandedDays[day] !== false;
                  return (
                  <div key={day} className="day-group">
                    <div className="day-header">
                      <span>{formatDate(day)}</span>
                      <button
                        className="day-toggle-btn"
                        onClick={() => toggleDayExpanded(day)}
                      >
                        {isExpanded ? '▼' : '▶'}
                      </button>
                    </div>
                    {isExpanded && acts.map(activity => (
                      <div key={activity.id} className="activity-item">
                        <div className={`activity-icon cat-${activity.category}`}>
                          {CATEGORY_ICONS[activity.category]}
                        </div>
                        <div className="activity-info">
                          <div className="activity-name">{activity.name}</div>
                          <div className="activity-meta">
                            {activity.time && <span>🕐 {activity.time}</span>}
                            {activity.duration_minutes > 0 && <span>⏳ {formatDuration(activity.duration_minutes)}</span>}
                            {activity.location && <span>📍 {activity.location}</span>}
                            <span style={{ textTransform: 'capitalize' }}>{activity.category}</span>
                          </div>
                          {activity.description && (
                            <div style={{ fontSize: '11px', color: 'var(--text-hint)', marginTop: '2px' }}>{activity.description}</div>
                          )}
                        </div>
                        <div className="activity-right">
                          <div className="activity-price">€{parseFloat(activity.price || 0).toFixed(0)}</div>
                          <div className="activity-actions">
                            <button className="btn-icon" onClick={() => { setEditingActivity(activity); setShowModal(true); }}>✏️</button>
                            <button className="btn-icon" onClick={() => handleDeleteActivity(activity.id)}>🗑️</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  );
                })}
                {undatedActivities.length > 0 && (() => {
                  const isExpanded = expandedDays['undated'] !== false;
                  return (
                  <div className="day-group">
                    <div className="day-header">
                      <span>📌 Tijekom putovanja (bez određenog datuma)</span>
                      <button
                        className="day-toggle-btn"
                        onClick={() => toggleDayExpanded('undated')}
                      >
                        {isExpanded ? '▼' : '▶'}
                      </button>
                    </div>
                    {isExpanded && undatedActivities.map(activity => (
                      <div key={activity.id} className="activity-item">
                        <div className={`activity-icon cat-${activity.category}`}>
                          {CATEGORY_ICONS[activity.category]}
                        </div>
                        <div className="activity-info">
                          <div className="activity-name">{activity.name}</div>
                          <div className="activity-meta">
                            {activity.location && <span>📍 {activity.location}</span>}
                            <span style={{ textTransform: 'capitalize' }}>{activity.category}</span>
                          </div>
                          {activity.description && (
                            <div style={{ fontSize: '11px', color: 'var(--text-hint)', marginTop: '2px' }}>{activity.description}</div>
                          )}
                        </div>
                        <div className="activity-right">
                          <div className="activity-price">€{parseFloat(activity.price || 0).toFixed(0)}</div>
                          <div className="activity-actions">
                            <button className="btn-icon" onClick={() => { setEditingActivity(activity); setShowModal(true); }}>✏️</button>
                            <button className="btn-icon" onClick={() => handleDeleteActivity(activity.id)}>🗑️</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  );
                })()}
              </>
            )
          )}

          {activeTab === 'mapa' && (
          <TripMap trip={trip} activities={activities} />
          )}
          
          {activeTab === 'lista' && (
            <ChecklistPanel tripId={id} trip={trip} />
          )}

          {activeTab === 'troškovi' && (
            <>
              <CategoryBudgets tripId={id} activities={activities} tripBudget={budget} />
              <CostCharts activities={activities} budget={budget} tripId={id} />
            </>
          )}
        </div>
      {/* ... postojeći sadržaj ... */}
        <Footer />
      </main>

      {showModal && (
        <ActivityModal
          activity={editingActivity}
          tripId={id}
          tripStartDate={trip.start_date}
          tripEndDate={trip.end_date}
          onClose={() => { setShowModal(false); setEditingActivity(null); }}
          onSaved={() => { setShowModal(false); setEditingActivity(null); fetchData(); }}
        />
      )}

      {showProfile && (
        <UserProfileModal onClose={() => setShowProfile(false)} />
      )}
    </div>
  );
}
