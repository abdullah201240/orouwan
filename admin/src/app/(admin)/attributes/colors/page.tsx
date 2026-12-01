'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Search, Edit, Trash2, Eye, Filter, Loader2 } from 'lucide-react';
import { colorsService } from '@/services/colors.service';
import type { Color } from '@/types';

export default function ColorsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [colors, setColors] = useState<Color[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalColors, setTotalColors] = useState(0);
  const [activeColors, setActiveColors] = useState(0);
  const [draftColors, setDraftColors] = useState(0);

  const { filters, setFilter } = useFilters({
    initialFilters: { status: 'all' },
  });

  // Fetch colors
  const fetchColors = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page: 1,
        limit: 100,
      };

      if (filters.status && filters.status !== 'all') {
        params.status = filters.status;
      }

      if (searchTerm) {
        params.search = searchTerm;
      }

      const result = await colorsService.getColors(params);
      setColors(result.data);
      setTotalColors(result.meta.total);
      
      const active = result.data.filter(c => c.status === 'active').length;
      const draft = result.data.filter(c => c.status === 'draft').length;
      setActiveColors(active);
      setDraftColors(draft);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load colors',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, [filters.status, searchTerm]);

  useEffect(() => {
    fetchColors();
  }, [fetchColors]);

  const filteredColors = useMemo(() => {
    return colors;
  }, [colors]);

  // Pagination
  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } = usePagination({
    totalItems: filteredColors.length,
    itemsPerPage: 10,
  });

  const paginatedColors = filteredColors.slice(startIndex, endIndex);

  // Handlers
  const handleView = (id: string) => {
    router.push(`/attributes/colors/${id}`);
  };

  const handleEdit = (id: string) => {
    router.push(`/attributes/colors/${id}/edit`);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete Color',
      html: `Are you sure you want to delete <strong>${name}</strong>?`,
      text: 'This action cannot be undone.',
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await colorsService.deleteColor(id);
        if (result.success) {
          await successDialog('Deleted!', `${name} has been deleted successfully.`);
          fetchColors();
        } else {
          Swal.fire({
            title: 'Error!',
            text: result.error || 'Failed to delete color',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      } catch (error: any) {
        Swal.fire({
          title: 'Error!',
          text: error.message || 'Failed to delete color',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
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
        const result = await colorsService.updateColor(id, { status: newStatus });
        if (result.success) {
          await successDialog('Updated!', `${name} status has been updated to ${newStatus}`);
          fetchColors();
        } else {
          Swal.fire({
            title: 'Error!',
            text: result.error || 'Failed to update status',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      } catch (error: any) {
        Swal.fire({
          title: 'Error!',
          text: error.message || 'Failed to update status',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Colors"
        description="Manage product color attributes"
        actions={
          <Button onClick={() => router.push('/attributes/colors/create')}>
            <Plus className="w-4 h-4 mr-2" />
            Add Color
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Total Colors</div>
          <div className="text-2xl font-bold mt-1">{totalColors}</div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Active</div>
          <div className="text-2xl font-bold mt-1 text-green-600">
            {activeColors}
          </div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Draft</div>
          <div className="text-2xl font-bold mt-1 text-yellow-600">
            {draftColors}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border rounded-lg p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search colors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={filters.status}
              onChange={(e) => setFilter('status', e.target.value)}
              className="border rounded-md px-3 py-2 text-sm"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border rounded-lg">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Color</TableHead>
                <TableHead>Hex Code</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedColors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <EmptyState
                      icon="search"
                      title="No colors found"
                      description="Try adjusting your search or filters"
                      action={{
                        label: 'Add Color',
                        onClick: () => router.push('/attributes/colors/create'),
                      }}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                paginatedColors.map((color) => (
                  <TableRow key={color.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded border cursor-pointer"
                          style={{ backgroundColor: color.hexCode }}
                          title={color.hexCode}
                        />
                        <div>
                          <div className="font-medium">{color.name}</div>
                          <div className="text-sm text-muted-foreground">{color.slug}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">{color.hexCode}</code>
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleStatusChange(color.id, color.name, color.status)}
                        className="cursor-pointer"
                      >
                        <StatusBadge
                          status={color.status}
                          type="product"
                        />
                      </button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleView(color.id)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(color.id)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(color.id, color.name)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination */}
      {!loading && (
        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredColors.length}
          startIndex={startIndex}
          endIndex={endIndex}
          itemsPerPage={itemsPerPage}
          onPageChange={goToPage}
          onItemsPerPageChange={setItemsPerPage}
          getPageNumbers={getPageNumbers}
        />
      )}
    </div>
  );
}
