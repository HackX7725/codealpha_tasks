import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api, setAuthToken, getAuthToken } from '../services/api';
import { getSocket } from '../services/socket';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (name: string, email: string, password?: string, title?: string) => Promise<void>;
  logout: () => void;
  switchUser: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const token = getAuthToken();
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const res = await api.getMe();
        setUser(res.user);
        const socket = getSocket();
        socket.emit('register_user', res.user);
      } catch (err) {
        console.warn('Token expired or invalid, logging out');
        setAuthToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const login = async (email: string, password = 'password123') => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    const socket = getSocket();
    socket.emit('register_user', res.user);
  };

  const switchUser = async (email: string) => {
    await login(email, 'password123');
  };

  const register = async (name: string, email: string, password = 'password123', title = 'Team Member') => {
    const res = await api.register({ name, email, password, title });
    setAuthToken(res.token);
    setUser(res.user);
    const socket = getSocket();
    socket.emit('register_user', res.user);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, switchUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
