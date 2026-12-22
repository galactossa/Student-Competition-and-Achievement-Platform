import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import {
  ACCESS_TOKEN_KEY,
  clearAuthToken,
  REFRESH_TOKEN_KEY,
  setAuthToken,
  USER_KEY
} from '../api/axios';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(readStoredUser);
  const [student, setStudent] = useState(null);
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(ACCESS_TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const sessionRequestRef = useRef(null);
  const sessionGenerationRef = useRef(0);
  const sessionWarningTimeRef = useRef(0);

  const applyMe = useCallback((data) => {
    setUser(data.user);
    setStudent(data.student || null);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }, []);

  const verifySession = useCallback(() => {
    const generation = sessionGenerationRef.current;
    if (sessionRequestRef.current?.generation === generation) {
      return sessionRequestRef.current.promise;
    }
    const request = { generation, promise: null };
    request.promise = authApi.me().finally(() => {
      if (sessionRequestRef.current === request) sessionRequestRef.current = null;
    });
    sessionRequestRef.current = request;
    return request.promise;
  }, []);

  const invalidateSessionVerification = useCallback(() => {
    sessionGenerationRef.current += 1;
    sessionRequestRef.current = null;
    return sessionGenerationRef.current;
  }, []);

  const warnSessionUnavailable = useCallback(() => {
    const now = Date.now();
    if (now - sessionWarningTimeRef.current < 30_000) return;
    sessionWarningTimeRef.current = now;
    toast.error('Server sementara tidak dapat memverifikasi sesi. Sesi Anda tetap tersimpan; coba lagi nanti.');
  }, []);

  const login = useCallback(async (email, password) => {
    const generation = invalidateSessionVerification();
    const response = await authApi.login({ email, password });
    const { user: loggedInUser, accessToken: newAccessToken, refreshToken } = response.data.data;
    // Penyimpanan lokal menyederhanakan sesi MVP, tetapi dapat dibaca skrip; cookie httpOnly mengurangi risiko tersebut.
    setAuthToken(newAccessToken, refreshToken, loggedInUser);
    setAccessToken(newAccessToken);
    setUser(loggedInUser);
    try {
      const me = await verifySession();
      if (generation !== sessionGenerationRef.current) return loggedInUser;
      applyMe(me.data.data);
      return me.data.data.user;
    } catch (error) {
      if (generation !== sessionGenerationRef.current) return loggedInUser;
      if ([401, 403, 404].includes(error.response?.status) && !error.config?._refreshUnavailable) {
        throw error;
      }
      warnSessionUnavailable();
      return loggedInUser;
    }
  }, [applyMe, invalidateSessionVerification, verifySession, warnSessionUnavailable]);

  const register = useCallback(async (payload) => {
    const generation = invalidateSessionVerification();
    const response = await authApi.register(payload);
    const { user: registeredUser, accessToken: newAccessToken, refreshToken } = response.data.data;
    setAuthToken(newAccessToken, refreshToken, registeredUser);
    setAccessToken(newAccessToken);
    setUser(registeredUser);
    try {
      const me = await verifySession();
      if (generation !== sessionGenerationRef.current) return registeredUser;
      applyMe(me.data.data);
      return me.data.data.user;
    } catch (error) {
      if (generation !== sessionGenerationRef.current) return registeredUser;
      if ([401, 403, 404].includes(error.response?.status) && !error.config?._refreshUnavailable) {
        throw error;
      }
      warnSessionUnavailable();
      return registeredUser;
    }
  }, [applyMe, invalidateSessionVerification, verifySession, warnSessionUnavailable]);

  const logout = useCallback(async () => {
    invalidateSessionVerification();
    try {
      if (localStorage.getItem(ACCESS_TOKEN_KEY)) await authApi.logout();
    } finally {
      clearAuthToken();
      setAccessToken(null);
      setUser(null);
      setStudent(null);
      navigate('/login', { replace: true });
    }
  }, [invalidateSessionVerification, navigate]);

  const refresh = useCallback(async () => {
    const generation = sessionGenerationRef.current;
    const response = await verifySession();
    if (generation === sessionGenerationRef.current) applyMe(response.data.data);
    return response.data.data;
  }, [applyMe, verifySession]);

  useEffect(() => {
    let active = true;
    const handleAuthExpired = () => {
      invalidateSessionVerification();
      clearAuthToken();
      setAccessToken(null);
      setUser(null);
      setStudent(null);
      setLoading(false);
      navigate('/login', { replace: true });
    };
    const handleOnline = () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (!token) return;
      const generation = sessionGenerationRef.current;
      setAuthToken(token, localStorage.getItem(REFRESH_TOKEN_KEY), readStoredUser());
      if (readStoredUser()) setLoading(false);
      verifySession()
        .then((response) => {
          if (!active || generation !== sessionGenerationRef.current) return;
          applyMe(response.data.data);
          setLoading(false);
        })
        .catch((error) => {
          if (!active || generation !== sessionGenerationRef.current) return;
          const status = error.response?.status;
          if ([401, 403, 404].includes(status) && !error.config?._refreshUnavailable) {
            invalidateSessionVerification();
            clearAuthToken();
            setUser(null);
            setStudent(null);
            setAccessToken(null);
            setLoading(false);
            return;
          }
          if (readStoredUser()) setLoading(false);
          warnSessionUnavailable();
        });
    };
    window.addEventListener('scap:auth-expired', handleAuthExpired);
    window.addEventListener('online', handleOnline);
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      clearAuthToken();
      setUser(null);
      setStudent(null);
      setAccessToken(null);
      setLoading(false);
      return () => {
        active = false;
        window.removeEventListener('scap:auth-expired', handleAuthExpired);
        window.removeEventListener('online', handleOnline);
      };
    }
    const generation = sessionGenerationRef.current;
    setAuthToken(token, localStorage.getItem(REFRESH_TOKEN_KEY), readStoredUser());
    if (readStoredUser()) setLoading(false);
    verifySession()
      .then((response) => {
        if (active && generation === sessionGenerationRef.current) {
          applyMe(response.data.data);
          setLoading(false);
        }
      }).catch((error) => {
        if (!active || generation !== sessionGenerationRef.current) return;
        const status = error.response?.status;
        if ([401, 403, 404].includes(status) && !error.config?._refreshUnavailable) {
          invalidateSessionVerification();
          clearAuthToken();
          setUser(null);
          setStudent(null);
          setAccessToken(null);
          setLoading(false);
          return;
        }
        if (readStoredUser()) setLoading(false);
        warnSessionUnavailable();
      });
    return () => {
      active = false;
      window.removeEventListener('scap:auth-expired', handleAuthExpired);
      window.removeEventListener('online', handleOnline);
    };
  }, [applyMe, invalidateSessionVerification, navigate, verifySession, warnSessionUnavailable]);

  const value = useMemo(() => ({
    user,
    student,
    accessToken,
    loading,
    isLoading: loading,
    isInitializing: loading,
    login,
    register,
    logout,
    refresh
  }), [user, student, accessToken, loading, login, register, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
