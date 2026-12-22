import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, jsonOptions } from './api';

const AuthContext = createContext(null);
const PLAYBACK_RATE_KEY = 'study-maths.playbackRate';

function normalizePlaybackRate(value) {
  const rate = Number(value);
  if (!Number.isFinite(rate) || rate < 0.1 || rate > 3) return 1;
  return Math.round(rate * 10) / 10;
}

function storedPlaybackRate() {
  try {
    return normalizePlaybackRate(window.localStorage.getItem(PLAYBACK_RATE_KEY) ?? 1);
  } catch {
    return 1;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playbackRate, setPlaybackRateState] = useState(storedPlaybackRate);
  const [playbackRateError, setPlaybackRateError] = useState('');
  const playbackRateTimer = useRef(null);

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // An account preference wins after login; logged-out browsers keep their
  // local preference. The provider sits above the routes, so changing videos
  // never resets the selected rate.
  useEffect(() => {
    if (!user) return;
    const rate = normalizePlaybackRate(user.playbackRate);
    setPlaybackRateState(rate);
    try {
      window.localStorage.setItem(PLAYBACK_RATE_KEY, String(rate));
    } catch {
      // The in-memory preference still works when storage is unavailable.
    }
  }, [user?.id, user?.playbackRate]);

  const updatePlaybackRate = useCallback((value) => {
    const rate = normalizePlaybackRate(value);
    setPlaybackRateState(rate);
    setPlaybackRateError('');
    try {
      window.localStorage.setItem(PLAYBACK_RATE_KEY, String(rate));
    } catch {
      // Keep the in-memory value if browser storage is blocked.
    }
    return rate;
  }, []);

  const savePlaybackRate = useCallback(async (value) => {
    if (playbackRateTimer.current) {
      clearTimeout(playbackRateTimer.current);
      playbackRateTimer.current = null;
    }
    const rate = updatePlaybackRate(value);
    if (!user) return rate;
    try {
      const data = await api('/api/account/playback-rate', jsonOptions('PUT', { playbackRate: rate }));
      setUser((current) => current ? { ...current, playbackRate: data.playbackRate } : current);
      setPlaybackRateError('');
    } catch {
      setPlaybackRateError('Saved in this browser; account sync failed.');
    }
    return rate;
  }, [user, updatePlaybackRate]);

  const schedulePlaybackRateSave = useCallback((value) => {
    if (!user) return;
    if (playbackRateTimer.current) clearTimeout(playbackRateTimer.current);
    playbackRateTimer.current = setTimeout(() => {
      playbackRateTimer.current = null;
      savePlaybackRate(value);
    }, 350);
  }, [user, savePlaybackRate]);

  useEffect(() => () => {
    if (playbackRateTimer.current) clearTimeout(playbackRateTimer.current);
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    playbackRate,
    playbackRateError,
    updatePlaybackRate,
    savePlaybackRate,
    schedulePlaybackRateSave,
    login: async (email, password) => {
      const data = await api('/api/auth/login', jsonOptions('POST', { email, password }));
      setUser(data.user);
      return data.user;
    },
    register: async (email, password) => {
      const data = await api('/api/auth/register', jsonOptions('POST', { email, password }));
      setUser(data.user);
      return data.user;
    },
    logout: async () => {
      await api('/api/auth/logout', { method: 'POST' });
      setUser(null);
    },
  }), [user, loading, playbackRate, playbackRateError, updatePlaybackRate, savePlaybackRate, schedulePlaybackRateSave]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
