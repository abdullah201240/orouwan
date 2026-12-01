"use client";
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
import { Building2, Plus, Search, Edit, Trash2, Users, Loader2, Briefcase } from 'lucide-react';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { employeesService } from '@/services/employees.service';
import type { Department } from '@/types';

export default function DepartmentsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data on component mount
  useEffect(() => {
    let isMounted = true;
      
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const data = await employeesService.getDepartments();
        if (isMounted) {
          setDepartments(data);
        }
      } catch {
        // Error handling can be added here if needed
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
  
    fetchData();
      
    return () => {
      isMounted = false;
    };
  }, []);

  const { filters, setFilter } = useFilters({
    initialFilters: { status: 'all' },
  });

  const filteredDepartments = useMemo(() => {
    let result = departments;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        d =>
          d.name.toLowerCase().includes(search) ||
          d.code.toLowerCase().includes(search) ||
          (d.description?.toLowerCase().includes(search) ?? false)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(d => d.status === filters.status);
    }

    return result;
  }, [departments, searchTerm, filters.status]);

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
    totalItems: filteredDepartments.length,
    itemsPerPage: 10,
  });

  const paginatedDepartments = filteredDepartments.slice(startIndex, endIndex);

  const handleDelete = async (id: string, name: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    const confirmed = await confirmDialog({
      title: 'Delete Department',
      html: `Delete <strong>${name}</strong>? This action cannot be undone and may fail if employees are assigned to this department.`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await employeesService.deleteDepartment(id);
        if (result.success) {
          await successDialog('Deleted!', `${name} has been deleted`);
          // Reload data after deletion
          setIsLoading(true);
          try {
            const data = await employeesService.getDepartments();
            setDepartments(data);
          } catch {
            // Error handled silently
          } finally {
            setIsLoading(false);
          }
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to delete department',
          icon: 'error',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const totalDepartments = departments.length;
  const activeDepartments = departments.filter(d => d.status === 'active').length;
  const totalEmployees = departments.reduce((sum, d) => sum + (d._count?.employees || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Departments" value={totalDepartments} trend="up" icon={Building2} description="All departments" />
        <KPICard title="Active" value={activeDepartments} trend="up" icon={Building2} description="Active departments" />
        <KPICard title="Total Employees" value={totalEmployees} trend="up" icon={Users} description="Across all departments" />
        <KPICard title="Avg Size" value={totalDepartments > 0 ? Math.round(totalEmployees / totalDepartments) : 0} trend="neutral" icon={Users} description="Employees per dept" />
      </div>

      <PageHeader
        title="Departments"
        description="Manage organizational departments"
        actions={
          <Button className="gap-2" onClick={() => router.push('/employees/departments/create')}>
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        }
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search departments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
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
            {filteredDepartments.length} department(s)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full min-w-200">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Department</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Code</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Employees</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Designations</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Description</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDepartments.length > 0 ? (
                paginatedDepartments.map((dept) => (
                  <tr key={dept.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium">{dept.name}</p>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <code className="text-xs bg-muted/50 px-2 py-1 rounded">{dept.code}</code>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{dept._count?.employees || 0}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{dept._count?.designations || 0}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden xl:table-cell line-clamp-2 max-w-xs">
                      {dept.description || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        dept.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                      }`}>
                        {dept.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/employees/departments/${dept.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(dept.id, dept.name)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>
                    <EmptyState icon="search" title="No departments found" description="Try adjusting your search or filters" />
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
          totalItems={filteredDepartments.length}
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
