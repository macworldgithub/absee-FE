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
  register: (data: { name: string; email: string; password: string; dealership?: string; dealerId?: number }) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize session from localStorage or verify with backend
  useEffect(() => {
    async function initAuth() {
      try {
        const storedToken = localStorage.getItem('neximet_auth_token');
        const storedUser = localStorage.getItem('neximet_user');

        if (storedToken && storedUser) {
          try {
            setUser(JSON.parse(storedUser));
            setToken(storedToken);

            // Verify with /auth/me in background
            const res = await fetch(`${API_BASE}/auth/me`, {
              headers: { Authorization: `Bearer ${storedToken}` },
            });

            if (res.ok) {
              const freshUser = await res.json();
              setUser(freshUser);
              localStorage.setItem('neximet_user', JSON.stringify(freshUser));
            } else if (res.status === 401) {
              // Token expired
              localStorage.removeItem('neximet_auth_token');
              localStorage.removeItem('neximet_user');
              setUser(null);
              setToken(null);
            }
          } catch {
            // Network offline or error, retain cached user
          }
        } else {
          // Check if session endpoint provides active identity
          try {
            const res = await fetch(`${API_BASE}/auth/session`);
            if (res.ok) {
              const session = await res.json();
              if (session && session.email) {
                setUser({
                  id: session.id,
                  name: session.name,
                  email: session.email,
                  role: session.role || 'ADMIN',
                  dealership: session.dealership || 'Booran Cheltenham Group',
                  dealerId: session.dealerId || 783,
                });
                if (session.token) {
                  setToken(session.token);
                  localStorage.setItem('neximet_auth_token', session.token);
                  localStorage.setItem('neximet_user', JSON.stringify(session));
                }
              }
            }
          } catch {
            // Ignore
          }
        }
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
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

  const register = async (userData: {
    name: string;
    email: string;
    password: string;
    dealership?: string;
    dealerId?: number;
  }) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return {
          success: false,
          message: data.message || 'Registration failed',
        };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('neximet_auth_token', data.token);
      localStorage.setItem('neximet_user', JSON.stringify(data.user));

      return { success: true, message: data.message || 'Registration successful' };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Network error connecting to authentication server',
      };
    }
  };

  const logout = () => {
    try {
      fetch(`${API_BASE}/auth/logout`, { method: 'POST' }).catch(() => {});
    } catch {}
    localStorage.removeItem('neximet_auth_token');
    localStorage.removeItem('neximet_user');
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
