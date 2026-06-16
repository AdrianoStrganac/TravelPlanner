import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from './../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth mora biti unutar AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const slowTimer = setTimeout(() => setSlowLoading(true), 3000);
      axios.get('/auth/me')
        .then(res => setUser(res.data.user))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => {
          clearTimeout(slowTimer);
          setSlowLoading(false);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await axios.post('/auth/login', { email, password });
    const { token, user } = res.data;
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(user);
    return user;
  };

  const register = async (name, email, password, phone, address) => {
    // Registracija samo kreira račun - ne prijavljuje korisnika automatski.
    // Korisnik se mora ručno prijaviti nakon registracije.
    const res = await axios.post('/auth/register', { name, email, password, phone, address });
    return res.data.user;
  };

  const updateProfile = async (data) => {
    const res = await axios.put('/auth/me', data);
    setUser(res.data.user);
    return res.data.user;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const res = await axios.put('/auth/password', { currentPassword, newPassword });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, slowLoading, login, register, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
};
