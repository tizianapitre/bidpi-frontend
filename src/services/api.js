import axios from 'axios';
import { API_BASE_URL } from '../config';
import { getToken } from '../utils/storage';

const BASE_URL = API_BASE_URL;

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
    const requestUrl = `${error.config?.baseURL || ''}${error.config?.url || ''}`;
    const message =
      error.response?.data?.message ||
      (status === 404
        ? `No se encontró el endpoint: ${requestUrl}`
        : error.message);
    return Promise.reject({ status, message, raw: error });
  }
);

export default api;
