/**
 * Axios API client with JWT interceptors.
 *
 * Token storage (hackathon scope):
 * - Access token: in-memory via setAccessToken() (AuthContext)
 * - Refresh token: localStorage (known limitation — not httpOnly secure cookie)
 */

import axios from 'axios';

const REFRESH_TOKEN_KEY = 'swasthya_refresh_token';

let accessToken = null;
let refreshPromise = null;

export const tokenStorage = {
  getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  setRefreshToken(token) {
    if (token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  },
  clear() {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios.post(
            `${import.meta.env.VITE_API_BASE_URL || '/api'}/auth/refresh/`,
            { refresh: refreshToken }
          );
        }
        const { data } = await refreshPromise;
        refreshPromise = null;

        setAccessToken(data.access);
        if (data.refresh) {
          tokenStorage.setRefreshToken(data.refresh);
        }

        originalRequest.headers.Authorization = `Bearer ${data.access}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        refreshPromise = null;
        setAccessToken(null);
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('auth:logout'));
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
