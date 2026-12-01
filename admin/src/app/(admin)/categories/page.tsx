"use client";
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tag, Plus, Search, Edit, Trash2, Eye, Layers, List, Image as ImageIcon, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { categoriesService } from '@/services/categories.service';
import type { Category } from '@/types/models';

export default function CategoriesPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const { filters, setFilter } = useFilters({
    initialFilters: {
      status: 'all',
    },
  });

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const result = await categoriesService.getCategories({
        page: 1,
        limit: 100,
        search: searchTerm || undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
      });
      setCategories(result.data);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filters.status]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filteredCategories = useMemo(() => {
    let result = categories;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        c =>
          c.name?.toLowerCase().includes(search) ||
          c.slug?.toLowerCase().includes(search)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(c => c.status === filters.status);
    }

    return result;
  }, [categories, searchTerm, filters.status]);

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
    totalItems: filteredCategories.length,
    itemsPerPage: 10,
  });

  const paginatedCategories = filteredCategories.slice(startIndex, endIndex);

  const handleStatusChange = async (categoryId: string, categoryName: string, newStatus: string) => {
    const confirmed = await confirmDialog({
      title: 'Update Status',
      html: `Change status for <strong>${categoryName}</strong>?`,
      icon: 'question',
      confirmColor: '#2563eb',
    });

    if (confirmed) {
      const result = await categoriesService.updateCategory(categoryId, { status: newStatus as 'active' | 'draft' | 'inactive' });
      if (result.success) {
        await successDialog('Updated!', `${categoryName} status has been updated to ${newStatus}`);
        fetchCategories();
      }
    }
  };

  const handleDelete = async (categoryId: string, categoryName: string) => {
    const confirmed = await confirmDialog({
      title: 'Are you sure?',
      html: `You are about to delete <strong>${categoryName}</strong>.<br/>This action cannot be undone!`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await categoriesService.deleteCategory(categoryId);
        
        if (result.success) {
          await successDialog('Deleted!', `${categoryName} has been deleted successfully`);
          window.location.reload();
        } else {
          await confirmDialog({
            title: 'Error',
            html: result.error || 'Failed to delete category',
            icon: 'error',
            confirmColor: '#dc2626',
          });
        }
      } catch {
        await confirmDialog({
          title: 'Error',
          html: 'An unexpected error occurred',
          icon: 'error',
          confirmColor: '#dc2626',
        });
      }
    }
  };

  const totalCategories = categories.length;
  const activeCategories = categories.filter(c => c.status === 'active').length;
  const inactiveCategories = categories.filter(c => c.status !== 'active').length;
  const draftCategories = categories.filter(c => c.status === 'draft').length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Categories" value={totalCategories} trend="up" icon={Tag} description="All categories" />
        <KPICard title="Active" value={activeCategories} trend="up" icon={Layers} description="Published categories" />
        <KPICard title="Inactive" value={inactiveCategories} trend="neutral" icon={List} description="Unpublished categories" />
        <KPICard title="Draft" value={draftCategories} trend="down" icon={Tag} description="Draft categories" />
      </div>

      <PageHeader
        title="Categories"
        description="Manage product categories"
        actions={
          <Button className="gap-2" onClick={() => router.push('/categories/create')}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        }
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search categories..."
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
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground ml-auto">
            {filteredCategories.length} categor(y/ies)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Name</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Image</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Slug</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Description</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCategories.length > 0 ? (
                paginatedCategories.map((category) => (
                  <tr key={category.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium">{category.name}</p>
                      <p className="text-xs text-muted-foreground">{category.slug}</p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden relative">
                        {category.image ? (
                          <Image src={category.image} alt={category.name} fill className="object-cover" unoptimized />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <code className="text-xs bg-muted/50 px-2 py-1 rounded">{category.slug}</code>
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell">
                      <p className="text-sm text-muted-foreground line-clamp-2 max-w-xs">{category.description}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Select value={category.status} onValueChange={(value) => handleStatusChange(category.id, category.name, value)}>
                        <SelectTrigger className="w-25 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-green-500" />
                              Active
                            </div>
                          </SelectItem>
                          <SelectItem value="draft">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-yellow-500" />
                              Draft
                            </div>
                          </SelectItem>
                          <SelectItem value="inactive">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-red-500" />
                              Inactive
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/categories/${category.id}`)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/categories/${category.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(category.id, category.name)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon="search"
                      title="No categories found"
                      description="Try adjusting your search or filters"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          )}
        </div>

        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredCategories.length}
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
