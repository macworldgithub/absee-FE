"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  dealership: string;
  dealerId: number;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const getApiBase = () => {
  if (typeof window !== 'undefined') {
    return '/api';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => ({ success: false }),
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize session strictly from localStorage and verify with backend
  useEffect(() => {
    async function initAuth() {
      try {
        const storedToken = localStorage.getItem('neximet_auth_token');
        const storedUser = localStorage.getItem('neximet_user');

        if (storedToken && storedUser) {
          try {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            setToken(storedToken);

            // Verify token validity against backend /auth/me
            const res = await fetch(`${getApiBase()}/auth/me`, {
              headers: { Authorization: `Bearer ${storedToken}` },
            });

            if (res.ok) {
              const freshUser = await res.json();
              setUser(freshUser);
              localStorage.setItem('neximet_user', JSON.stringify(freshUser));
            } else if (res.status === 401) {
              // Token is invalid or expired
              localStorage.removeItem('neximet_auth_token');
              localStorage.removeItem('neximet_user');
              setUser(null);
              setToken(null);
            }
          } catch {
            // Keep parsed user if offline/transient error
          }
        } else {
          // No active credentials stored - user is unauthenticated
          setUser(null);
          setToken(null);
        }
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    try {
      const res = await fetch(`${getApiBase()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          message: data.message || 'Invalid email or password',
        };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('neximet_auth_token', data.token);
      localStorage.setItem('neximet_user', JSON.stringify(data.user));

      return { success: true, message: data.message || 'Login successful' };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Network error connecting to authentication server',
      };
    }
  };

  const logout = () => {
    try {
      fetch(`${getApiBase()}/auth/logout`, { method: 'POST' }).catch(() => {});
    } catch {}
    localStorage.removeItem('neximet_auth_token');
    localStorage.removeItem('neximet_user');
    setUser(null);
    setToken(null);

    // Immediately take user out of portal and send to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/auth';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
