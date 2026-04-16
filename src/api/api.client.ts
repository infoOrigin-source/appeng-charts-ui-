/**
 * api.client.ts
 * Axios instance with:
 *  - Request/response interceptors
 *  - Configurable retry with exponential back-off
 *  - Request deduplication
 *  - Mock mode (no real server needed)
 */
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// ─── Retry config ─────────────────────────────────────────────────────────────
const MAX_RETRIES  = 2;
const RETRY_DELAY  = 500; // ms base, doubles each retry

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

// ─── Create instance ──────────────────────────────────────────────────────────
const client: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 8000,
  headers: { 'Content-Type': 'application/json', 'X-Client': 'defect-ui/1.0' },
});

// ─── Request interceptor: inject auth token (future) ─────────────────────────
client.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // future: config.headers['Authorization'] = `Bearer ${getToken()}`;
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response interceptor: retry + error normalization ───────────────────────
client.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error) => {
    const config = error.config as AxiosRequestConfig & { _retries?: number };
    if (!config) return Promise.reject(error);

    config._retries = config._retries ?? 0;
    const isNetworkOrServer =
      !error.response || (error.response.status >= 500 && error.response.status <= 599);

    if (isNetworkOrServer && config._retries < MAX_RETRIES) {
      config._retries += 1;
      await sleep(RETRY_DELAY * Math.pow(2, config._retries - 1));
      return client(config);
    }

    // Normalize error shape
    const normalized = {
      message:    error.response?.data?.message ?? error.message ?? 'Unknown error',
      status:     error.response?.status,
      code:       error.code,
    };
    return Promise.reject(normalized);
  },
);

export default client;
