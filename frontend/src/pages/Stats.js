import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { statsAPI, tripsAPI } from '../utils/api';
import Footer from '../components/layout/Footer';
import UserProfileModal from '../components/layout/UserProfileModal';
import {
  PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, ResponsiveContainer, Legend
} from 'recharts';

const CATEGORY_COLORS = {
  smještaj: '#1D9E75', prijevoz: '#378ADD', hrana: '#D4537E',
  atrakcija: '#7F77DD', kupovina: '#EF9F27', ostalo: '#888780'
};
const LABELS = {
  smještaj: 'Smještaj', prijevoz: 'Prijevoz', hrana: 'Hrana',
  atrakcija: 'Atrakcije', kupovina: 'Kupovina', ostalo: 'Ostalo'
};

const toNum = (v) => parseFloat(v || 0);

export default function Stats() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

useEffect(() => {
    Promise.all([statsAPI.get(), tripsAPI.getAll()])
      .then(([statsRes, tripsRes]) => {
        setStats(statsRes.data);
        setTrips(tripsRes.data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="loading-spinner" />Učitavanje...</div>;
  if (!stats) return <div className="loading-screen">Greška pri učitavanju statistika</div>;

  const totalSpent = toNum(stats.totals.total_spent);
  const tripCount = stats.totals.trip_count;
  const activityCount = stats.totals.activity_count;
  const avgPerTrip = tripCount > 0 ? totalSpent / tripCount : 0;

  const pieData = stats.byCategory.map(c => ({
    name: LABELS[c.category] || c.category,
    value: parseFloat(toNum(c.total).toFixed(2)),
    cat: c.category
  }));

  const yearData = stats.byYear.map(y => ({
    year: String(y.year),
    putovanja: y.count,
    troškovi: parseFloat(toNum(y.spent).toFixed(2))
  }));

  const mostCommonCategory = stats.byCategory.length > 0
    ? stats.byCategory.reduce((a, b) => a.count > b.count ? a : b)
    : null;

  // Plan vs stvarno po putovanju (samo putovanja s postavljenim budžetom > 0)
  const budgetVsSpentData = (stats.budgetVsSpent || [])
    .filter(t => toNum(t.budget) > 0)
    .map(t => ({
      name: t.name,
      Budžet: parseFloat(toNum(t.budget).toFixed(2)),
      Potrošeno: parseFloat(toNum(t.spent).toFixed(2))
    }));

  // Budžet vs stvarna potrošnja po kategoriji (zbrojeno preko svih putovanja)
  const categoryBudgetMap = {};
  (stats.categoryBudgets || []).forEach(b => { categoryBudgetMap[b.category] = toNum(b.budget); });
  const categoryBudgetData = stats.byCategory
    .filter(c => toNum(c.total) > 0 || toNum(categoryBudgetMap[c.category]) > 0)
    .map(c => ({
      name: LABELS[c.category] || c.category,
      Budžet: parseFloat(toNum(categoryBudgetMap[c.category]).toFixed(2)),
      Potrošeno: parseFloat(toNum(c.total).toFixed(2))
    }));

  const totalBudget = (stats.budgetVsSpent || []).reduce((sum, t) => sum + toNum(t.budget), 0);
  const budgetDiff = totalBudget - totalSpent;

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/home" className="sidebar-logo">
          ✈️ <span>Travel</span> Planner
        </Link>
     <nav className="sidebar-nav">
       <div className="nav-section-label">Izbornik</div>
        <Link to="/home" className="nav-item">🏠 Početna</Link>
        <Link to="/dashboard" className="nav-item">🗺️ Moja putovanja</Link>
        <div className="nav-item active">📊 Statistike</div>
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
        <div className="page-header">
          <div>
            <div className="page-title">📊 Statistike</div>
            <div className="page-subtitle">Pregled svih putovanja i troškova</div>
          </div>
        </div>

        <div className="page-body">
          {tripCount === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <h3>Još nema podataka</h3>
              <p>Kreirajte putovanje i dodajte aktivnosti da biste vidjeli statistike</p>
              <Link to="/dashboard" className="btn btn-primary">+ Kreiraj putovanje</Link>
            </div>
          ) : (
            <>
              {/* KPI kartice */}
              <div className="stats-grid" style={{ marginBottom: 24 }}>
                <div className="stat-card">
                    <div className="stat-label">Ukupno potrošeno</div>
                    <div className="stat-value positive">€{totalSpent.toFixed(0)}</div>
                    <div className="stat-sub">kroz {tripCount} {tripCount === 1 ? 'putovanje' : 'putovanja'}</div>
                    <div className="stat-sub" style={{ color: 'var(--teal)', fontWeight: 600, marginTop: 2 }}>
                    ⌀ €{avgPerTrip.toFixed(0)} po putovanju
                </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Prosjek po putovanju</div>
                  <div className="stat-value">€{avgPerTrip.toFixed(0)}</div>
                  <div className="stat-sub">{activityCount} aktivnosti ukupno</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Najviše aktivnosti</div>
                  <div className="stat-value" style={{ textTransform: 'capitalize' }}>
                    {mostCommonCategory ? LABELS[mostCommonCategory.category] : '—'}
                  </div>
                  <div className="stat-sub">{mostCommonCategory ? `${mostCommonCategory.count} aktivnosti` : ''}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Najskuplje putovanje</div>
                  <div className="stat-value" style={{ fontSize: 16 }}>
                    {stats.topDest?.name || '—'}
                  </div>
                  <div className="stat-sub">
                    {stats.topDest ? `€${toNum(stats.topDest.total).toFixed(0)}` : ''}
                  </div>
                </div>
                {totalBudget > 0 && (
                  <div className="stat-card">
                    <div className="stat-label">Budžet vs potrošeno</div>
                    <div className="stat-value" style={{ color: budgetDiff >= 0 ? 'var(--teal)' : 'var(--danger)' }}>
                      €{totalBudget.toFixed(0)}
                    </div>
                    <div className="stat-sub" style={{ color: budgetDiff >= 0 ? 'var(--teal)' : 'var(--danger)', fontWeight: 600 }}>
                      {budgetDiff >= 0 ? `✓ €${budgetDiff.toFixed(0)} ispod budžeta` : `⚠️ €${Math.abs(budgetDiff).toFixed(0)} preko budžeta`}
                    </div>
                  </div>
                )}
              </div>

              {/* Grafovi */}
              <div className="charts-grid" style={{ marginBottom: 16 }}>
                <div className="card card-body">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Troškovi po kategoriji</div>
                  {pieData.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Nema podataka</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false} fontSize={11}>
                          {pieData.map(entry => (
                            <Cell key={entry.cat} fill={CATEGORY_COLORS[entry.cat] || '#888'} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `€${toNum(value).toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="card card-body">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Putovanja po godini</div>
                  {yearData.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Nema podataka</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={yearData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="putovanja" fill="#1D9E75" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Budžet vs stvarna potrošnja */}
              {(budgetVsSpentData.length > 0 || categoryBudgetData.some(c => c.Budžet > 0)) && (
                <div className="charts-grid" style={{ marginBottom: 16 }}>
                  {budgetVsSpentData.length > 0 && (
                    <div className="card card-body">
                      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>💰 Plan vs stvarno — po putovanju</div>
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={budgetVsSpentData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value) => `€${toNum(value).toFixed(2)}`} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="Budžet" fill="#378ADD" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Potrošeno" fill="#1D9E75" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {categoryBudgetData.some(c => c.Budžet > 0) && (
                    <div className="card card-body">
                      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>💰 Plan vs stvarno — po kategoriji</div>
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={categoryBudgetData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value) => `€${toNum(value).toFixed(2)}`} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="Budžet" fill="#378ADD" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Potrošeno" fill="#1D9E75" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}

              {budgetVsSpentData.length === 0 && !categoryBudgetData.some(c => c.Budžet > 0) && (
                <div className="card card-body" style={{ marginBottom: 16, textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 13 }}>
                  💡 Postavi budžet putovanja ili sub-budžete po kategoriji da bi vidio usporedbu plana i stvarne potrošnje.
                </div>
              )}

              {/* Najčešće destinacije */}
              {stats.topDestinations.length > 0 && (
                <div className="card card-body">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>🏆 Top destinacije po broju posjeta</div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 500, color: '#6b7280' }}>#</th>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 500, color: '#6b7280' }}>Destinacija</th>
                        <th style={{ textAlign: 'right', padding: '8px 0', fontWeight: 500, color: '#6b7280' }}>Posjeta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.topDestinations.map((d, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '10px 0', fontWeight: 600, color: 'var(--teal)' }}>
                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                          </td>
                          <td style={{ padding: '10px 0' }}>{d.destination}</td>
                          <td style={{ textAlign: 'right', padding: '10px 0', fontWeight: 600 }}>
                            {d.visit_count}x
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      {/* ... postojeći sadržaj ... */}
        <Footer />
      </main>

      {showProfile && <UserProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}