import axios from 'axios';

const LOCAL_URL = 'http://localhost:5000/api';
const RENDER_URL = 'https://officemanagemesytem-quick-service-g9qa.onrender.com/api';

/**
 * Resolve the API base URL automatically from env or current hostname.
 */
export const getUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  if (typeof window !== 'undefined') {
    const { hostname } = window.location;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return LOCAL_URL;
    }
  }

  return RENDER_URL;
};

const api = axios.create({
  baseURL: getUrl(),
});

// Add a request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add a response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

export const grantBonus = (staffId, amount, reason, date) => 
  api.post(`/admin/staff/${staffId}/bonus`, { amount, reason, date });
