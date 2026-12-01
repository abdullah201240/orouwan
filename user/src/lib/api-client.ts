import type { ApiError } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiErrorClass extends Error implements ApiError {
  statusCode: number;
  error?: string;

  constructor(message: string, statusCode: number, error?: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.error = error;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = "An error occurred";
    let error: string | undefined;

    try {
      const data = await response.json();
      message = data.message || message;
      error = data.error;
    } catch {
      message = `HTTP ${response.status}: ${response.statusText}`;
    }

    throw new ApiErrorClass(message, response.status, error);
  }

  return response.json() as Promise<T>;
}

export async function apiGet<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  // Determine if we should use cache based on environment or options
  const isServer = typeof window === "undefined";
  
  const response = await fetch(`${API_URL}${path}`, {
    method: "GET",
    ...options,
    // On server (during build/ISR), we want to allow Next.js to cache.
    // On client, we can use default browser behavior.
    cache: options?.cache || (isServer ? undefined : "no-store"),
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  return handleResponse<T>(response);
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    ...options,
    credentials: "include", // Include cookies for authentication
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiPut<T>(
  path: string,
  body?: unknown,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    ...options,
    credentials: "include", // Include cookies for authentication
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "PATCH",
    ...options,
    credentials: "include", // Include cookies for authentication
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiDelete<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> || {}),
  };

  // Remove Content-Type for DELETE requests with no body (Fastify requirement)
  const hasBody = options?.body !== undefined;
  if (!hasBody) {
    delete headers['Content-Type'];
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    ...options,
    credentials: "include", // Include cookies for authentication
    headers: hasBody ? {
      "Content-Type": "application/json",
      ...headers,
    } : headers,
    body: options?.body,
  });

  return handleResponse<T>(response);
}
