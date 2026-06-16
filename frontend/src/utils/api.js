import axios from 'axios';

// Lokalno (CRA dev server) koristi proxy na /api.
// Na Renderu se postavi REACT_APP_API_URL na URL backend servisa, npr.
// https://travel-planner-backend.onrender.com/api
const baseURL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const tripsAPI = {
  getAll: () => api.get('/trips'),
  getById: (id) => api.get(`/trips/${id}`),
  create: (data) => api.post('/trips', data),
  update: (id, data) => api.put(`/trips/${id}`, data),
  delete: (id) => api.delete(`/trips/${id}`)
};

export const activitiesAPI = {
  getByTrip: (tripId) => api.get(`/activities?tripId=${tripId}`),
  create: (data) => api.post('/activities', data),
  update: (id, data) => api.put(`/activities/${id}`, data),
  delete: (id) => api.delete(`/activities/${id}`)
};

export const destinationsAPI = {
  getAll: (params) => api.get('/destinations', { params }),
  getById: (id) => api.get(`/destinations/${id}`),
  toggleFavorite: (id) => api.post(`/destinations/${id}/favorite`)
};

export const budgetsAPI = {
  getByTrip: (tripId) => api.get(`/budgets/${tripId}`),
  set: (tripId, category, budget_amount) => api.put(`/budgets/${tripId}`, { category, budget_amount })
};

export const checklistsAPI = {
  getByTrip: (tripId) => api.get(`/checklists?tripId=${tripId}`),
  create: (data) => api.post('/checklists', data),
  update: (id, data) => api.put(`/checklists/${id}`, data),
  delete: (id) => api.delete(`/checklists/${id}`),
  reorder: (items) => api.put('/checklists/reorder', { items })
};

export const statsAPI = {
  get: () => api.get('/stats')
};

export default api;
