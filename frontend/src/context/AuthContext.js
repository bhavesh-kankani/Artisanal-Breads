'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '@/lib/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Logout action
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('bakery_token');
    localStorage.removeItem('bakery_user');
  };

  // 1. Check for existing token and fetch profile on client mount
  useEffect(() => {
    async function loadUser() {
      try {
        const storedToken = localStorage.getItem('bakery_token');
        const storedUser = localStorage.getItem('bakery_user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));

          // Verify token is still valid with backend
          try {
            const res = await authAPI.getMe();
            if (res.data) {
              setUser(res.data);
              localStorage.setItem('bakery_user', JSON.stringify(res.data));
            }
          } catch (e) {
            // Token expired or invalid
            console.warn('Session expired, logging out:', e.message);
            logout();
          }
        }
      } catch (e) {
        console.error('Failed to load user session:', e);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  // 2. Login action
  const login = async (credentials) => {
    const res = await authAPI.login(credentials);
    if (res.success && res.data) {
      const { token: newToken, ...userData } = res.data;
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('bakery_token', newToken);
      localStorage.setItem('bakery_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error(res.message || 'Login failed');
  };

  // 3. Register action
  const register = async (formData) => {
    const res = await authAPI.register(formData);
    if (res.success && res.data) {
      const { token: newToken, ...userData } = res.data;
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('bakery_token', newToken);
      localStorage.setItem('bakery_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error(res.message || 'Registration failed');
  };

  // 4. Update Profile action (PATCH /api/auth/me)
  const updateProfile = async (profileData) => {
    const res = await authAPI.updateMe(profileData);
    if (res.success && res.data) {
      setUser(res.data);
      localStorage.setItem('bakery_user', JSON.stringify(res.data));
      return res.data;
    }
    throw new Error(res.message || 'Failed to update profile');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        loading,
        login,
        register,
        updateProfile,
        logout,
        isAuthModalOpen,
        setIsAuthModalOpen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
