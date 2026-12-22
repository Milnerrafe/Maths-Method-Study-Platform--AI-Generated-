import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, jsonOptions } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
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
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
