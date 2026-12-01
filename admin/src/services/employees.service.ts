/**
 * Employees Service
 * Handles all employee CRUD operations with the API using the standard apiClient
 */

import { apiClient } from './api';
import type { Employee, Department, Designation, PaginatedResponse } from '@/types';

class EmployeesService {
  async getEmployees(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    departmentId?: string;
  }): Promise<PaginatedResponse<Employee>> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.departmentId) queryParams.set('departmentId', params.departmentId);

    const query = queryParams.toString();
    const endpoint = `/employees${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedResponse<Employee>>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    return { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };
  }

  async getEmployee(id: string): Promise<Employee | null> {
    const result = await apiClient.get<Employee>(`/employees/${id}`);
    
    if (result.success && result.data) {
      return result.data;
    }

    return null;
  }

  async createEmployee(employee: Partial<Employee>): Promise<{ success: boolean; id?: string; error?: string }> {
    const result = await apiClient.post<{ id: string }>('/employees', employee);
    return {
      success: result.success,
      id: result.data?.id,
      error: result.error
    };
  }

  async updateEmployee(id: string, employee: Partial<Employee>): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.put(`/employees/${id}`, employee);
    return {
      success: result.success,
      error: result.error
    };
  }

  async deleteEmployee(id: string): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.delete(`/employees/${id}`);
    return {
      success: result.success,
      error: result.error
    };
  }

  async resetPassword(id: string): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.post(`/employees/${id}/reset-password`);
    return {
      success: result.success,
      error: result.error
    };
  }

  async uploadEmployeeImage(id: string, file: File): Promise<{ success: boolean; error?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    
    const result = await apiClient.postFormData(`/employees/${id}/image`, formData);
    return {
      success: result.success,
      error: result.error
    };
  }

  async deleteEmployeeImage(id: string): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.delete(`/employees/${id}/image`);
    return {
      success: result.success,
      error: result.error
    };
  }

  async getDepartments(): Promise<Department[]> {
    const result = await apiClient.get<PaginatedResponse<Department>>('/departments');
    
    if (result.success && result.data) {
      return result.data.data;
    }

    return [];
  }

  async getDepartment(id: string): Promise<Department | null> {
    const result = await apiClient.get<Department>(`/departments/${id}`);
    
    if (result.success && result.data) {
      return result.data;
    }

    return null;
  }

  async createDepartment(department: Partial<Department>): Promise<{ success: boolean; id?: string; error?: string }> {
    const result = await apiClient.post<{ id: string }>('/departments', department);
    return {
      success: result.success,
      id: result.data?.id,
      error: result.error
    };
  }

  async updateDepartment(id: string, department: Partial<Department>): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.put(`/departments/${id}`, department);
    return {
      success: result.success,
      error: result.error
    };
  }

  async deleteDepartment(id: string): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.delete(`/departments/${id}`);
    return {
      success: result.success,
      error: result.error
    };
  }

  async getDesignations(params?: { departmentId?: string; status?: string }): Promise<Designation[]> {
    const queryParams = new URLSearchParams();
    
    if (params?.departmentId) queryParams.set('departmentId', params.departmentId);
    if (params?.status) queryParams.set('status', params.status);

    const query = queryParams.toString();
    const endpoint = `/designations${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedResponse<Designation>>(endpoint);
    
    if (result.success && result.data) {
      return result.data.data;
    }

    return [];
  }

  async getDesignation(id: string): Promise<Designation | null> {
    const result = await apiClient.get<Designation>(`/designations/${id}`);
    
    if (result.success && result.data) {
      return result.data;
    }

    return null;
  }

  async createDesignation(designation: Partial<Designation>): Promise<{ success: boolean; id?: string; error?: string }> {
    const result = await apiClient.post<{ id: string }>('/designations', designation);
    return {
      success: result.success,
      id: result.data?.id,
      error: result.error
    };
  }

  async updateDesignation(id: string, designation: Partial<Designation>): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.put(`/designations/${id}`, designation);
    return {
      success: result.success,
      error: result.error
    };
  }

  async deleteDesignation(id: string): Promise<{ success: boolean; error?: string }> {
    const result = await apiClient.delete(`/designations/${id}`);
    return {
      success: result.success,
      error: result.error
    };
  }
}

export const employeesService = new EmployeesService();
export type { Employee as ServiceEmployee, Department as ServiceDepartment, Designation as ServiceDesignation };