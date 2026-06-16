import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TripDetails from './pages/TripDetails';
import Stats from './pages/Stats';
import Home from './pages/Home';
import './index.css';

const PrivateRoute = ({ children }) => {
  const { user, loading, slowLoading } = useAuth();
  if (loading) {
    return (
      <div className="loading-screen">
        Učitavanje...
        {slowLoading && <div style={{ marginTop: 8, fontSize: 14 }}>⏳ Molimo pričekajte da dohvatimo potrebne podatke...</div>}
      </div>
    );
  }
  return user ? children : <Navigate to="/login" />;
};

const PublicRoute = ({ children }) => {
  const { user, loading, slowLoading } = useAuth();
  if (loading) {
    return (
      <div className="loading-screen">
        Učitavanje...
        {slowLoading && <div style={{ marginTop: 8, fontSize: 14 }}>⏳ Molimo pričekajte da dohvatimo potrebne podatke...</div>}
      </div>
    );
  }
  return !user ? children : <Navigate to="/dashboard" />;
};

function App() {
  useEffect(() => {
    const stored = localStorage.getItem('darkMode');
    document.documentElement.classList.toggle('dark', stored === 'true');
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/home" />} />
          <Route path="/home" element={<PrivateRoute><Home /></PrivateRoute>} />    
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/trips/:id" element={<PrivateRoute><TripDetails /></PrivateRoute>} />
          <Route path="/statistike" element={<PrivateRoute><Stats /></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
