// src/services/api.ts
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Interceptor de REQUEST: injeta o Bearer token ──────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('@AutoSlot:token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Interceptor de RESPONSE: trata 401 e 403 ──────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      // Token expirado ou inválido — limpa sessão e redireciona para login
      localStorage.removeItem('@AutoSlot:token');
      localStorage.removeItem('@AutoSlot:user');
      window.location.href = '/login';
    }

    if (status === 403) {
      // Sem permissão — redireciona para página de acesso negado
      window.location.href = '/acesso-negado';
    }

    return Promise.reject(error);
  }
);

export default api;