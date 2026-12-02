
import axios from 'axios';

const api = axios.create({
  baseURL: 'https://saga-backend-6bcy.onrender.com',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Enviar el token en cada petición.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
