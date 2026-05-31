import React, { createContext, useContext, useEffect, useState } from 'react';
import { login as loginService } from '../services/authService';
import { clearSession, getToken, getUser, saveToken, saveUser } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const [storedToken, storedUser] = await Promise.all([getToken(), getUser()]);
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const data = await loginService(email, password);
    await saveToken(data.token);
    await saveUser(data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    await clearSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
