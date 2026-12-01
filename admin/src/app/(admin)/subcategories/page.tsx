"use client";
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Swal from 'sweetalert2';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tag, Plus, Search, Edit, Trash2, Eye, Layers, List, Image as ImageIcon, FolderTree } from 'lucide-react';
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
import { subcategoriesService } from '@/services/subcategories.service';
import type { Subcategory } from '@/types';

const ITEMS_PER_PAGE = 10;

export default function SubcategoriesPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [totalSubcategories, setTotalSubcategories] = useState(0);
  const [activeSubcategories, setActiveSubcategories] = useState(0);
  const [draftSubcategories, setDraftSubcategories] = useState(0);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const hasInitialFetch = useRef(false);

  const { filters, setFilter } = useFilters({
    initialFilters: {
      status: 'all',
      category: 'all',
    },
  });

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchTerm]);

  const refetchSubcategories = useCallback(async (showFullLoader = false) => {
    if (showFullLoader) setLoading(true);
    else setTableLoading(true);
    try {
      const params: Record<string, any> = {
        page: 1,
        limit: 100,
      };

      if (filters.status && filters.status !== 'all') {
        params.status = filters.status;
      }

      if (filters.category && filters.category !== 'all') {
        params.categoryId = filters.category;
      }

      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      const result = await subcategoriesService.getSubcategories(params);
      setSubcategories(result.data);
      setTotalSubcategories(result.meta.total);
      const active = result.data.filter(s => s.status === 'active').length;
      const draft = result.data.filter(s => s.status === 'draft').length;
      setActiveSubcategories(active);
      setDraftSubcategories(draft);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load subcategories',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setTableLoading(false);
      setLoading(false);
    }
  }, [filters.status, filters.category, debouncedSearch]);

  useEffect(() => {
    if (hasInitialFetch.current) return;
    hasInitialFetch.current = true;

    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const [categoriesData, subcategoriesData] = await Promise.all([
          subcategoriesService.getCategories(),
          subcategoriesService.getSubcategories({ page: 1, limit: 100 }),
        ]);
        setCategories(categoriesData);
        setSubcategories(subcategoriesData.data);
        setTotalSubcategories(subcategoriesData.meta.total);
        const active = subcategoriesData.data.filter(s => s.status === 'active').length;
        const draft = subcategoriesData.data.filter(s => s.status === 'draft').length;
        setActiveSubcategories(active);
        setDraftSubcategories(draft);
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!hasInitialFetch.current) return;
    refetchSubcategories(false);
  }, [filters.status, filters.category, debouncedSearch, refetchSubcategories]);

  const filteredSubcategories = useMemo(() => {
    return subcategories;
  }, [subcategories]);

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
    totalItems: filteredSubcategories.length,
    itemsPerPage: ITEMS_PER_PAGE,
  });

  const paginatedSubcategories = filteredSubcategories.slice(startIndex, endIndex);

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || 'Unknown';
  };

  const handleStatusChange = async (id: string, name: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    
    const confirmed = await confirmDialog({
      title: 'Update Status',
      html: `Change status for <strong>${name}</strong> to ${newStatus}?`,
      icon: 'question',
      confirmColor: '#2563eb',
    });

    if (confirmed) {
      try {
        const result = await subcategoriesService.updateSubcategory(id, { status: newStatus });
        if (result.success) {
          await successDialog('Updated!', `${name} status has been updated to ${newStatus}`);
          refetchSubcategories();
        } else {
          Swal.fire({
            title: 'Error!',
            text: result.error || 'Failed to update status',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to update status',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: 'Are you sure?',
      html: `Delete <strong>${name}</strong>? This cannot be undone!`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await subcategoriesService.deleteSubcategory(id);
        if (result.success) {
          await successDialog('Deleted!', `${name} has been deleted`);
          refetchSubcategories();
        } else {
          Swal.fire({
            title: 'Error!',
            text: result.error || 'Failed to delete subcategory',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete subcategory',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Subcategories" value={totalSubcategories} trend="up" icon={FolderTree} description="All subcategories" />
        <KPICard title="Active" value={activeSubcategories} trend="up" icon={Layers} description="Published subcategories" />
        <KPICard title="Draft" value={draftSubcategories} trend="neutral" icon={List} description="Draft subcategories" />
        <KPICard title="Categories" value={categories.length} trend="up" icon={Tag} description="Parent categories" />
      </div>

      <PageHeader
        title="Subcategories"
        description="Manage product subcategories"
        actions={
          <Button className="gap-2" onClick={() => router.push('/subcategories/create')}>
            <Plus className="h-4 w-4" />
            Add Subcategory
          </Button>
        }
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search subcategories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filters.category} onValueChange={(value) => setFilter('category', value)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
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
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground ml-auto">
            {filteredSubcategories.length} subcategor(y/ies)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Name</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Category</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Image</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Slug</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Description</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tableLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-muted-foreground">Loading subcategories...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedSubcategories.length > 0 ? (
                paginatedSubcategories.map((sub) => (
                  <tr key={sub.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium">{sub.name}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm">{getCategoryName(sub.categoryId)}</span>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden relative">
                        {sub.image ? (
                          <Image src={sub.image} alt={sub.name} fill sizes="48px" className="object-cover" />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell">
                      <code className="text-xs bg-muted/50 px-2 py-1 rounded">{sub.slug}</code>
                    </td>
                    <td className="py-3 px-4 hidden xl:table-cell">
                      <p className="text-sm text-muted-foreground line-clamp-2 max-w-xs">{sub.description}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Select value={sub.status} onValueChange={() => handleStatusChange(sub.id, sub.name, sub.status)}>
                        <SelectTrigger className="w-25 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/subcategories/${sub.id}`)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/subcategories/${sub.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(sub.id, sub.name)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>
                    <EmptyState icon="search" title="No subcategories found" description="Try adjusting your search or filters" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!tableLoading && filteredSubcategories.length > 0 && (
          <DataTablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={filteredSubcategories.length}
            startIndex={startIndex}
            endIndex={endIndex}
            onPageChange={goToPage}
            onItemsPerPageChange={setItemsPerPage}
            getPageNumbers={getPageNumbers}
          />
        )}
      </div>
    </div>
  );
}
