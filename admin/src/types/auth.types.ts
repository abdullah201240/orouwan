/**
 * Types - Employee Management
 * Production-grade type definitions
 */

export type EmployeeStatus = 'active' | 'inactive' | 'resigned';
export type DepartmentStatus = 'active' | 'inactive';
export type DesignationStatus = 'active' | 'inactive';

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: EmployeeStatus;
  image?: string;
  joinDate?: string;
  mustChangePassword: boolean;
  salary?: number;
  address?: string;
  emergencyContact?: string;
  department?: {
    id: string;
    name: string;
  };
  designation?: {
    id: string;
    title: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: DepartmentStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface Designation {
  id: string;
  title: string;
  code: string;
  level: string;
  description?: string;
  minSalary?: number;
  maxSalary?: number;
  status: DesignationStatus;
  departmentId: string;
  department?: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: boolean;
  statusCode: number;
  message: string;
  errors?: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  refreshExpiresIn: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string;
  imageKitId?: string;
}

export interface LoginResponse extends AuthTokens {
  mustChangePassword: boolean;
  user: AuthUser;
}

export interface RefreshResponse extends AuthTokens {}

export interface Session {
  sessionId: string;
  device: string;
  ip: string;
  lastActive: string;
  createdAt: string;
}

export interface User extends AuthUser {
  imageKitId?: string;
  phone?: string;
  image?: string;
  status: EmployeeStatus;
  mustChangePassword?: boolean;
  department?: {
    id: string;
    name: string;
  };
  designation?: {
    id: string;
    title: string;
  };
}