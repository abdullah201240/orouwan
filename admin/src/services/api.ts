/**
 * API Client
 * Production-grade with automatic token refresh
 */

import type { ApiResponse } from '@/types/common.types';
import { config } from '@/lib/config';
import { authService } from './auth.service';

class ApiClient {
  private baseURL: string;
  private timeout: number;
  private retries: number;

  constructor(baseURL?: string, timeout?: number, retries = 3) {
    this.baseURL = baseURL || config.apiUrl;
    this.timeout = timeout || config.apiTimeout;
    this.retries = retries;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        const headers: Record<string, string> = {
          ...(options.headers as Record<string, string>),
        };

        // Don't set Content-Type for FormData or when there's no body
        if (options.body instanceof FormData) {
          // Let browser set Content-Type with boundary for FormData
        } else if (options.body !== undefined) {
          // Only set Content-Type when there's a body
          headers['Content-Type'] = 'application/json';
        }

        const response = await fetch(`${this.baseURL}${endpoint}`, {
          ...options,
          signal: controller.signal,
          headers,
          credentials: 'include', // Include cookies for authentication
        });

        clearTimeout(timeoutId);

        if (response.status === 401 && attempt === 1) {
          // Try to refresh token via cookies
          const refreshed = await authService.refreshToken();
          if (refreshed) {
            continue;
          }
          // Token refresh failed - redirect to login
          authService.logout();
          window.location.href = '/login';
          throw new Error('Session expired. Redirecting to login...');
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.message || `HTTP ${response.status}: ${response.statusText}`);
        }

        // Handle 204 No Content
        if (response.status === 204) {
          return { success: true, data: undefined as unknown as T };
        }

        const data = await response.json();
        return { success: true, data: data as T };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        if (lastError.message.includes('HTTP 4')) break;
        if (attempt < this.retries) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    return {
      success: false,
      data: {} as T,
      error: lastError?.message || 'Request failed after retries',
    };
  }

  async get<T>(url: string, params?: Record<string, unknown>): Promise<ApiResponse<T>> {
    const queryString = params 
      ? '?' + new URLSearchParams(
          Object.entries(params)
            .filter((entry) => entry[1] !== undefined && entry[1] !== null)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    return this.request<T>(`${url}${queryString}`, { method: 'GET' });
  }

  async post<T>(url: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(url: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'PUT',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(url: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'PATCH',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(url: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async postFormData<T>(url: string, formData: FormData): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      method: 'POST',
      body: formData as unknown as BodyInit,
    });
  }

  async postFormDataWithTimeout<T>(url: string, formData: FormData, timeout: number): Promise<ApiResponse<T>> {
    // Create a separate request with custom timeout for file uploads
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(`${this.baseURL}${url}`, {
          method: 'POST',
          signal: controller.signal,
          body: formData as unknown as BodyInit,
          credentials: 'include',
        });

        clearTimeout(timeoutId);

        if (response.status === 401 && attempt === 1) {
          const refreshed = await authService.refreshToken();
          if (refreshed) {
            continue;
          }
          authService.logout();
          window.location.href = '/login';
          throw new Error('Session expired. Redirecting to login...');
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.message || `HTTP ${response.status}: ${response.statusText}`);
        }

        if (response.status === 204) {
          return { success: true, data: undefined as unknown as T };
        }

        const data = await response.json();
        return { success: true, data: data as T };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        if (lastError.message.includes('HTTP 4')) break;
        if (attempt < this.retries) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    return {
      success: false,
      data: {} as T,
      error: lastError?.message || 'Request failed after retries',
    };
  }
}

export const apiClient = new ApiClient();