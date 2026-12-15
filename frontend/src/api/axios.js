import axios from 'axios';

export const ACCESS_TOKEN_KEY = 'scap_access_token';
export const REFRESH_TOKEN_KEY = 'scap_refresh_token';
export const USER_KEY = 'scap_user';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' }
});

let refreshPromise = null;

export function setAuthToken(accessToken, refreshToken, user) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
}

export function clearAuthToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  delete api.defaults.headers.common.Authorization;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function expireSession() {
  clearAuthToken();
  window.dispatchEvent(new Event('scap:auth-expired'));
}

function isAuthEndpoint(config, endpoint) {
  const url = config?.url?.split(/[?#]/, 1)[0] || '';
  return url.endsWith(`/auth/${endpoint}`);
}

function refreshAccessToken(refreshToken) {
  if (!refreshPromise) {
    refreshPromise = axios.post(`${baseURL}/auth/refresh`, { refreshToken })
      .then((response) => {
        const accessToken = response.data.data.accessToken;
        if (typeof accessToken !== 'string' || !accessToken) {
          throw new Error('Refresh response tidak berisi access token.');
        }
        setAuthToken(accessToken, refreshToken);
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    if (isAuthEndpoint(originalRequest, 'login') || isAuthEndpoint(originalRequest, 'register')) {
      return Promise.reject(error);
    }

    if (isAuthEndpoint(originalRequest, 'refresh')) {
      expireSession();
      return Promise.reject(error);
    }

    if (!originalRequest || originalRequest._retry) {
      expireSession();
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      expireSession();
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      const accessToken = await refreshAccessToken(refreshToken);
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      if ([401, 403].includes(refreshError.response?.status)) {
        expireSession();
        return Promise.reject(refreshError);
      }

      originalRequest._refreshUnavailable = true;
      return Promise.reject(error);
    }
  }
);

export default api;
