import axios from 'axios';
import { getToken } from '../lib/secureSession';

export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://gameapi.coredeskafrica.cloud';
const API_PREFIX = '/api';

const client = axios.create({
  baseURL: BASE_URL + API_PREFIX,
  timeout: 15000,
});

client.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message) && message.length > 0) return message.join('\n');
    if (typeof message === 'string' && message.trim()) return message;
    if (error.code === 'ECONNABORTED') return 'Le serveur met trop de temps a repondre.';
    if (!error.response) return `Impossible de joindre le serveur: ${BASE_URL}`;
  }

  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export default client;
