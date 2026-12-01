"use client";
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Search, Edit, Eye, Trash2, Users, UserCheck, UserX, Building2, Loader2 } from 'lucide-react';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import Image from 'next/image';
import { getImageUrl } from '@/lib/utils';
import { employeesService } from '@/services/employees.service';
import type { Employee, EmployeeStatus, Department } from '@/types';
import { useAuth } from '@/context/AuthContext';

export default function EmployeesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<{id: string; name: string}[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const { filters, setFilter } = useFilters({
    initialFilters: {
      status: 'all',
      department: 'all',
    },
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [emps, depts] = await Promise.all([
        employeesService.getEmployees(),
        employeesService.getDepartments(),
      ]);
      setEmployees(emps.data || []);
      setDepartments((depts || []).map((d: Department) => ({ id: d.id, name: d.name })));
    } catch {
      Swal.fire({
        title: 'Error',
        text: 'Failed to load employees. Please try again.',
        icon: 'error',
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      const load = async () => {
        await loadData();
      };
      load();
    }
  }, [isAuthenticated]);

  const filteredEmployees = useMemo(() => {
    let result = employees;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        e =>
          e.name.toLowerCase().includes(search) ||
          e.email.toLowerCase().includes(search) ||
          e.designation?.title?.toLowerCase().includes(search)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(e => e.status === filters.status);
    }

    if (filters.department && filters.department !== 'all') {
      result = result.filter(e => e.department?.id === filters.department);
    }

    return result;
  }, [employees, searchTerm, filters.status, filters.department]);

  const {
    currentPage,
    itemsPerPage,
    totalPages,
    startIndex,
    endIndex,
    goToPage,
    setItemsPerPage,
    getPageNumbers,
  } = usePagination({
    totalItems: filteredEmployees.length,
    itemsPerPage: 10,
  });

  const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);

  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => e.status === 'active').length;
  const inactiveEmployees = employees.filter(e => e.status === 'inactive').length;

  const handleStatusChange = async (id: string, name: string, newStatus: EmployeeStatus) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: 'Update Status',
      html: `Change status for <strong>${name}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, update',
      cancelButtonText: 'Cancel',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      const updateResult = await employeesService.updateEmployee(id, { status: newStatus });
      if (updateResult.success) {
        setEmployees(prev => prev.map(e => e.id === id ? { ...e, status: newStatus } : e));
        Swal.fire({
          title: 'Updated!',
          text: `${name} status updated to ${newStatus}`,
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: 'Are you sure?',
      html: `Delete <strong>${name}</strong>? This cannot be undone!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      const deleteResult = await employeesService.deleteEmployee(id);
      if (deleteResult.success) {
        setEmployees(prev => prev.filter(e => e.id !== id));
        Swal.fire({
          title: 'Deleted!',
          text: `${name} has been deleted`,
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Employees" value={totalEmployees} trend="up" icon={Users} description="All employees" />
        <KPICard title="Active" value={activeEmployees} trend="up" icon={UserCheck} description="Active employees" />
        <KPICard title="Inactive" value={inactiveEmployees} trend="neutral" icon={UserX} description="Inactive employees" />
        <KPICard title="Departments" value={departments.length} trend="up" icon={Building2} description="Total departments" />
      </div>

      <PageHeader
        title="Employees"
        description="Manage your team members"
        actions={
          <Link href="/employees/create">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Employee
            </Button>
          </Link>
        }
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filters.department} onValueChange={(value) => setFilter('department', value)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Filter by department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={(value) => setFilter('status', value)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground ml-auto">
            {filteredEmployees.length} employee(s)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full min-w-200">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Employee</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Phone</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Department</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Designation</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Join Date</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Address</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEmployees.length > 0 ? (
                paginatedEmployees.map((emp) => (
                  <tr key={emp.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          {emp.image ? (
                            <Image src={getImageUrl(emp.image)} alt={emp.name} width={40} height={40} className="rounded-full object-cover" />
                          ) : (
                            <span className="text-base font-semibold text-primary">
                              {emp.name.split(' ').map(n => n[0]).join('')}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{emp.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm hidden md:table-cell">{emp.phone || '-'}</td>
                    <td className="py-3 px-4 text-sm hidden md:table-cell">{emp.department?.name}</td>
                    <td className="py-3 px-4 text-sm hidden lg:table-cell">{emp.designation?.title}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden xl:table-cell">
                      {emp.joinDate ? new Date(emp.joinDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden xl:table-cell truncate max-w-37.5">{emp.address || '-'}</td>
                    <td className="py-3 px-4">
                      <Select value={emp.status} onValueChange={(value) => handleStatusChange(emp.id, emp.name, value as EmployeeStatus)}>
                        <SelectTrigger className="w-27.5 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/employees/${emp.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Link href={`/employees/${emp.id}/edit`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(emp.id, emp.name)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9}>
                    <EmptyState icon="search" title="No employees found" description="Try adjusting your search or filters" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredEmployees.length}
          startIndex={startIndex}
          endIndex={endIndex}
          onPageChange={goToPage}
          onItemsPerPageChange={setItemsPerPage}
          getPageNumbers={getPageNumbers}
        />
      </div>
    </div>
  );
}