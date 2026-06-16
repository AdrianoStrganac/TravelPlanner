import React, { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, ResponsiveContainer
} from 'recharts';
import { budgetsAPI } from '../../utils/api';

const CATEGORY_COLORS = {
  smještaj: '#1D9E75', prijevoz: '#378ADD', hrana: '#D4537E',
  atrakcija: '#7F77DD', kupovina: '#EF9F27', ostalo: '#888780'
};

const LABELS = {
  smještaj: 'Smještaj', prijevoz: 'Prijevoz', hrana: 'Hrana',
  atrakcija: 'Atrakcije', kupovina: 'Kupovina', ostalo: 'Ostalo'
};

const toNum = (v) => parseFloat(v || 0);

export default function CostCharts({ activities, budget, tripId }) {
  const [categoryBudgets, setCategoryBudgets] = useState({});

  useEffect(() => {
    if (!tripId) return;
    budgetsAPI.getByTrip(tripId)
      .then(res => {
        const map = {};
        res.data.forEach(b => { map[b.category] = toNum(b.budget_amount); });
        setCategoryBudgets(map);
      })
      .catch(err => console.error(err));
  }, [tripId, activities]);

  if (!activities || activities.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <h3>Nema podataka za prikaz</h3>
        <p>Dodajte aktivnosti da biste vidjeli grafove troškova</p>
      </div>
    );
  }

  const byCat = {};
  activities.forEach(a => {
    byCat[a.category] = (byCat[a.category] || 0) + toNum(a.price);
  });
  const pieData = Object.entries(byCat)
    .map(([cat, value]) => ({
      name: LABELS[cat] || cat,
      value: parseFloat(toNum(value).toFixed(2)),
      cat
    }))
    .sort((a, b) => b.value - a.value);

  const byDay = {};
  let undatedTotal = 0;
  activities.forEach(a => {
    if (!a.date) {
      undatedTotal += toNum(a.price);
      return;
    }
    const dayKey = a.date.split('T')[0];
    if (!byDay[dayKey]) byDay[dayKey] = { sortKey: dayKey, total: 0 };
    byDay[dayKey].total += toNum(a.price);
  });
  const barData = Object.values(byDay)
    .sort((a, b) => new Date(a.sortKey) - new Date(b.sortKey))
    .map(({ sortKey, total }) => ({
      day: new Date(sortKey).toLocaleDateString('hr-HR', { day: 'numeric', month: 'short' }),
      total: parseFloat(toNum(total).toFixed(2))
    }));
  if (undatedTotal > 0) {
    barData.push({ day: 'Bez datuma', total: parseFloat(undatedTotal.toFixed(2)) });
  }

  const totalCost = parseFloat(activities.reduce((s, a) => s + toNum(a.price), 0).toFixed(2));
  const budgetNum = toNum(budget);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload?.length) {
      return (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
          <div style={{ fontWeight: 500 }}>{payload[0].name || payload[0].payload.day}</div>
          <div style={{ color: '#1D9E75' }}>€{toNum(payload[0].value).toFixed(2)}</div>
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <div className="charts-grid cost-charts-grid">
        <div className="card card-body">
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16 }}>Troškovi po kategoriji</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={75} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                {pieData.map((entry) => (
                  <Cell key={entry.cat} fill={CATEGORY_COLORS[entry.cat] || '#888'} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card card-body">
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16 }}>Troškovi po danu</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="total" name="Troškovi" fill="#1D9E75" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card card-body" style={{ marginTop: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Pregled po kategorijama</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ textAlign: 'left', padding: '6px 0', fontWeight: 500, color: '#6b7280' }}>Kategorija</th>
              <th style={{ textAlign: 'right', padding: '6px 0', fontWeight: 500, color: '#6b7280' }}>Iznos</th>
              <th style={{ textAlign: 'right', padding: '6px 0', fontWeight: 500, color: '#6b7280' }}>Udio</th>
              <th style={{ textAlign: 'right', padding: '6px 0', fontWeight: 500, color: '#6b7280' }}>Preostalo</th>
            </tr>
          </thead>
          <tbody>
            {pieData.map(item => {
              const catBudget = categoryBudgets[item.cat];
              const hasBudget = catBudget !== undefined && catBudget > 0;
              const remaining = hasBudget ? catBudget - toNum(item.value) : null;
              const overCat = hasBudget && remaining < 0;
              return (
                <tr key={item.cat} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '8px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: CATEGORY_COLORS[item.cat] || '#888' }} />
                    {item.name}
                  </td>
                  <td style={{ textAlign: 'right', padding: '8px 0', fontWeight: 500 }}>€{toNum(item.value).toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '8px 0', color: '#6b7280' }}>
                    {totalCost > 0 ? ((toNum(item.value) / totalCost) * 100).toFixed(1) : 0}%
                  </td>
                  <td style={{ textAlign: 'right', padding: '8px 0' }}>
                    {hasBudget ? (
                      <span style={{
                        fontWeight: 700,
                        color: overCat ? '#E24B4A' : '#1D9E75',
                        background: overCat ? '#FCEBEB' : '#E1F5EE',
                        padding: '3px 8px',
                        borderRadius: 999,
                        fontSize: 12
                      }}>
                        {overCat ? `⚠️ -€${Math.abs(remaining).toFixed(2)}` : `€${remaining.toFixed(2)}`}
                      </span>
                    ) : (
                      <span style={{ color: '#9ca3af' }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
            <tr style={{ borderTop: '2px solid #e5e7eb' }}>
              <td style={{ padding: '8px 0', fontWeight: 600 }}>Ukupno</td>
              <td style={{ textAlign: 'right', padding: '8px 0', fontWeight: 600 }}>€{totalCost.toFixed(2)}</td>
              <td style={{ textAlign: 'right', padding: '8px 0' }}>100%</td>
              <td style={{ textAlign: 'right', padding: '8px 0' }}></td>
            </tr>
          </tbody>
        </table>

        {budgetNum > 0 && (() => {
          const remainingTotal = budgetNum - totalCost;
          const overTotal = remainingTotal < 0;
          return (
            <div className={`remaining-budget-box ${overTotal ? 'over' : ''}`}>
              <div className="remaining-budget-label">
                {overTotal ? '⚠️ Prekoračen ukupni budžet' : '💚 Preostali ukupni budžet'}
              </div>
              <div className="remaining-budget-amount">
                {overTotal ? '-' : '+'}€{Math.abs(remainingTotal).toFixed(2)}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}