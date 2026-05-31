import axios from 'axios';
import { getToken } from '../utils/storage';

// Cambiar la IP según el entorno:
// - Emulador Android: http://10.0.2.2:8080
// - Simulador iOS / web: http://localhost:8080
// - Dispositivo físico: http://<IP_LOCAL>:8080
const BASE_URL = 'http://10.0.2.2:8080';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message;
    return Promise.reject({ status, message, raw: error });
  }
);

export default api;
