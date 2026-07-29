'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient } from './api';

interface User {
  id: string;
  email: string;
  businessName: string | null;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

interface MeResponse {
  user: User;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, businessName?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const ACCESS_TOKEN_KEY = 'receptionai_access_token';
const REFRESH_TOKEN_KEY = 'receptionai_refresh_token';

function getStoredTokens(): { accessToken: string | null; refreshToken: string | null } {
  if (typeof window === 'undefined') {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

function storeTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, check if we have stored tokens and validate them
  useEffect(() => {
    const validateSession = async () => {
      const { accessToken, refreshToken } = getStoredTokens();

      if (!accessToken && !refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await apiClient.get<MeResponse>('/auth/me');
        setUser(data.user);
      } catch {
        // Token is invalid or expired; try refresh
        if (refreshToken) {
          try {
            const refreshData = await apiClient.post<AuthResponse>('/auth/refresh', { refreshToken });
            storeTokens(refreshData.accessToken, refreshData.refreshToken);
            // Re-fetch user with new token
            const data = await apiClient.get<MeResponse>('/auth/me');
            setUser(data.user);
          } catch {
            clearTokens();
          }
        } else {
          clearTokens();
        }
      }

      setIsLoading(false);
    };

    validateSession();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiClient.post<AuthResponse>('/auth/login', { email, password });
    storeTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const signup = useCallback(async (email: string, password: string, businessName?: string) => {
    const data = await apiClient.post<AuthResponse>('/auth/signup', { email, password, businessName });
    storeTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
