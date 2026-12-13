import { useState, useEffect, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshUser = useCallback(() => {
    const token = getStoredToken();
    if (!token) {
      return Promise.resolve().then(() => {
        setUser(null);
        setLoading(false);
      });
    }
    return apiRequest('/api/auth/me')
      .then((data) => {
        setUser(data.user || null);
      })
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return undefined;
    let active = true;
    apiRequest('/api/auth/me')
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {
        setStoredToken('');
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const completeAuth = (token, nextUser) => {
    setStoredToken(token);
    setUser(nextUser);
  };

  const logout = () => {
    setStoredToken('');
    sessionStorage.removeItem('ss_admin_2fa_ok');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, completeAuth, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
