import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [panelUrl, setPanelUrl] = useState('https://fp.volyxhost.com');
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const data = await api('/api/auth/me');
      setUser(data.user);
      setNotifications(data.notifications || []);
      if (data.panel_url) setPanelUrl(data.panel_url);
      return data.user;
    } catch {
      setUser(null);
      setNotifications([]);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setNotifications([]);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, notifications, setNotifications, panelUrl, loading, refreshMe, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
