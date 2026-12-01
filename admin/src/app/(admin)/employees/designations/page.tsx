"use client";
import { useState, useMemo, useCallback, useEffect } from 'react';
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
import { Briefcase, Plus, Search, Edit, Trash2, Users, TrendingUp, Loader2 } from 'lucide-react';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { employeesService } from '@/services/employees.service';
import type { Designation } from '@/types';

export default function DesignationsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const data = await employeesService.getDesignations();
        if (isMounted) {
          setDesignations(data);
        }
      } catch {
        // Error handled silently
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

  const filteredDesignations = useMemo(() => {
    let result = designations;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        d =>
          d.title.toLowerCase().includes(search) ||
          d.code.toLowerCase().includes(search) ||
          (d.department?.name?.toLowerCase().includes(search) ?? false)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(d => d.status === filters.status);
    }

    return result;
  }, [designations, searchTerm, filters.status]);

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
    totalItems: filteredDesignations.length,
    itemsPerPage: 10,
  });

  const paginatedDesignations = filteredDesignations.slice(startIndex, endIndex);

  const formatCurrency = useCallback((amount: number) => `৳${(amount / 1000).toFixed(0)}K`, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await employeesService.getDesignations();
      setDesignations(data);
    } catch {
      // Error handled silently
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDelete = useCallback(async (id: string, title: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    const confirmed = await confirmDialog({
      title: 'Delete Designation',
      html: `Delete <strong>${title}</strong>? This action cannot be undone and may fail if employees are assigned to this designation.`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await employeesService.deleteDesignation(id);
        if (result.success) {
          await successDialog('Deleted!', `${title} has been deleted`);
          loadData();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to delete designation',
          icon: 'error',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  }, [loadData]);

  const totalDesignations = designations.length;
  const activeDesignations = designations.filter(d => d.status === 'active').length;
  const totalEmployees = designations.reduce((sum, d) => sum + (d._count?.employees || 0), 0);

  const avgSalary = useMemo(() => 
    designations.length > 0 
      ? Math.round(designations.reduce((sum, d) => sum + (d.minSalary || 0) + (d.maxSalary || 0), 0) / (designations.length * 2))
      : 0,
    [designations]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Designations" value={totalDesignations} trend="up" icon={Briefcase} description="All designations" />
        <KPICard title="Active" value={activeDesignations} trend="up" icon={Briefcase} description="Active designations" />
        <KPICard title="Total Employees" value={totalEmployees} trend="up" icon={Users} description="Across all roles" />
        <KPICard title="Avg Salary" value={avgSalary > 0 ? formatCurrency(avgSalary) : 'N/A'} trend="up" icon={TrendingUp} description="Average range" />
      </div>

      <PageHeader
        title="Designations"
        description="Manage job titles and roles"
        actions={
          <Button className="gap-2" onClick={() => router.push('/employees/designations/create')}>
            <Plus className="h-4 w-4" />
            Add Designation
          </Button>
        }
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search designations..."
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
            {filteredDesignations.length} designation(s)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full min-w-200">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Title</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Code</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Department</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Level</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Employees</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Salary Range</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDesignations.length > 0 ? (
                paginatedDesignations.map((desig) => (
                  <tr key={desig.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium">{desig.title}</p>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <code className="text-xs bg-muted/50 px-2 py-1 rounded">{desig.code}</code>
                    </td>
                    <td className="py-3 px-4 text-sm hidden lg:table-cell">{desig.department?.name || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded-full">
                        {desig.level}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{desig._count?.employees || 0}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm hidden xl:table-cell">
                      {desig.minSalary ? formatCurrency(desig.minSalary) : 'N/A'} - {desig.maxSalary ? formatCurrency(desig.maxSalary) : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        desig.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                      }`}>
                        {desig.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/employees/designations/${desig.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(desig.id, desig.title)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8}>
                    <EmptyState icon="search" title="No designations found" description="Try adjusting your search or filters" />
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
          totalItems={filteredDesignations.length}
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
