import { config } from '@/lib/config';
import type { AuthUser, User, Session } from '@/types';

const STORAGE_KEYS = {
  USER: 'auth_user',
} as const;

class AuthServiceClass {
  private user: User | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;
  private tokenCheckInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.loadFromStorage();
    this.startTokenMonitor();
  }

  private loadFromStorage(): void {
    if (typeof window === 'undefined') return;
    const u = localStorage.getItem(STORAGE_KEYS.USER);
    if (!u) {
      this.user = null;
      return;
    }
    try {
      this.user = JSON.parse(u);
    } catch {
      localStorage.removeItem(STORAGE_KEYS.USER);
      this.user = null;
    }
  }

  private saveUserToStorage(user: AuthUser, mustChangePassword: boolean): void {
    if (typeof window === 'undefined') return;
    const fullUser: User = { ...user, status: 'active', mustChangePassword };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(fullUser));
    this.user = fullUser;
  }

  private startTokenMonitor(): void {
    if (typeof window === 'undefined') return;
    if (this.tokenCheckInterval) return;
    // Check token validity every 30 seconds
    this.tokenCheckInterval = setInterval(async () => {
      if (this.user && !await this.checkTokenValidity()) {
        await this.runRefresh();
      }
    }, 30000);
  }

  async checkTokenValidity(): Promise<boolean> {
    try {
      const res = await fetch(`${config.apiUrl}/auth/me`, {
        method: 'POST',
        credentials: 'include', // Send cookies
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  private clearStorage(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEYS.USER);
    if (this.tokenCheckInterval) {
      clearInterval(this.tokenCheckInterval);
      this.tokenCheckInterval = null;
    }
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.user = null;
  }

  async login(email: string, password: string) {
    try {
      const res = await fetch(`${config.apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include', // Include cookies
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.message || 'Login failed' };
      this.saveUserToStorage(data.user, data.mustChangePassword);
      this.startTokenMonitor();
      return { success: true, user: data.user, mustChangePassword: data.mustChangePassword };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  async refreshToken(): Promise<boolean> {
    if (this.isRefreshing && this.refreshPromise !== null) return this.refreshPromise;
    this.isRefreshing = true;
    const promise = this.runRefresh();
    this.refreshPromise = promise;
    return promise;
  }

  private async runRefresh(): Promise<boolean> {
    try {
      const res = await fetch(`${config.apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Send cookies
      });
      if (!res.ok) { this.clearStorage(); return false; }
      await res.json();
      if (this.user) {
        this.saveUserToStorage(this.user, this.user.mustChangePassword ?? false);
      }
      return true;
    } catch { this.clearStorage(); return false; }
    finally { this.isRefreshing = false; this.refreshPromise = null; }
  }

  async logout(): Promise<void> {
    try {
      await fetch(`${config.apiUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch  {
      // Ignore errors
    } finally { 
      this.clearStorage(); 
      this.clearBrowserCookies();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  }

  private clearBrowserCookies(): void {
    if (typeof document === 'undefined') return;
    document.cookie.split(';').forEach(c => {
      const [name] = c.trim().split('=');
      document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/';
    });
  }

  async revokeAllSessions(): Promise<boolean> {
    try {
      const res = await fetch(`${config.apiUrl}/auth/revoke-all`, {
        method: 'POST',
        credentials: 'include', // Send cookies
      });
      if (res.ok) { this.clearStorage(); return true; }
      return false;
    } catch { return false; }
  }

  async getSessions(): Promise<Session[]> {
    try {
      const res = await fetch(`${config.apiUrl}/auth/sessions`, {
        credentials: 'include', // Send cookies
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.sessions || [];
    } catch { return []; }
  }

  async changePassword(cp: string, np: string, cmp: string) {
    try {
      const res = await fetch(`${config.apiUrl}/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Send cookies
        body: JSON.stringify({ currentPassword: cp, newPassword: np, confirmPassword: cmp }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.message || 'Failed' };
      return { success: true };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  async updateProfile(name: string, phone: string) {
    try {
      const res = await fetch(`${config.apiUrl}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.message || 'Failed' };
      this.saveUserToStorage({ ...this.user!, ...data.user }, this.user?.mustChangePassword || false);
      return { success: true, user: data };
    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : 'Network error' };
    }
  }

  getUser(): User | null {
    if (!this.user) this.loadFromStorage();
    return this.user;
  }

  async fetchCurrentUser(): Promise<User | null> {
    try {
      const res = await fetch(`${config.apiUrl}/auth/me`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        this.clearStorage();
        return null;
      }
      const userData = await res.json();
      const user: User = { ...userData, status: 'active' };
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      }
      this.user = user;
      return user;
    } catch {
      this.clearStorage();
      return null;
    }
  }

  getAccessToken(): string | null {
    // Tokens are stored in HTTP-only cookies, not accessible from client-side
    // This method returns null as tokens are managed by the browser
    return null;
  }

  isAuthenticated(): boolean {
    return !!this.user;
  }
}

export const authService = new AuthServiceClass();