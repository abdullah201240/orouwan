'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService } from '@/services/auth.service';
import type { User, Session } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; mustChangePassword?: boolean }>;
  logout: () => Promise<void>;
  revokeAllSessions: () => Promise<boolean>;
  getSessions: () => Promise<Session[]>;
  changePassword: (c: string, n: string, cnf: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (name: string, phone: string) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const svc = authService;
      if (svc.isAuthenticated()) {
        const user = await svc.fetchCurrentUser();
        setUser(user);
      }
      setIsLoading(false);
    };
    initializeAuth();
  }, []);

  const loginAction = async (email: string, password: string) => {
    const result = await authService.login(email, password);
    if (result.success) setUser(authService.getUser());
    return result;
  };

  const logoutAction = async () => {
    await authService.logout();
    setUser(null);
  };

  const revokeAllAction = async () => {
    const result = await authService.revokeAllSessions();
    if (result) setUser(null);
    return result;
  };

  const changePasswordAction = async (c: string, n: string, cnf: string) => authService.changePassword(c, n, cnf);

  const updateProfileAction = async (name: string, phone: string) => {
    const result = await authService.updateProfile(name, phone);
    if (result.success) {
      const updatedUser = authService.getUser();
      setUser(updatedUser);
    }
    return result;
  };

  const refreshUserAction = async () => {
    const updatedUser = await authService.fetchCurrentUser();
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      isLoading,
      login: loginAction,
      logout: logoutAction,
      revokeAllSessions: revokeAllAction,
      getSessions: () => authService.getSessions(),
      changePassword: changePasswordAction,
      updateProfile: updateProfileAction,
      refreshUser: refreshUserAction,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be within AuthProvider');
  return context;
}