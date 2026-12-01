'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Search, Edit, Trash2, Eye, Filter, Loader2, Shirt } from 'lucide-react';
import { fabricsService } from '@/services/fabrics.service';
import type { Fabric } from '@/types';

export default function FabricsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalFabrics, setTotalFabrics] = useState(0);
  const [activeFabrics, setActiveFabrics] = useState(0);
  const [draftFabrics, setDraftFabrics] = useState(0);

  const { filters, setFilter } = useFilters({
    initialFilters: { status: 'all' },
  });

  // Fetch fabrics
  const fetchFabrics = useCallback(async () => {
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

      const result = await fabricsService.getFabrics(params);
      setFabrics(result.data);
      setTotalFabrics(result.meta.total);
      
      const active = result.data.filter(sc => sc.status === 'active').length;
      const draft = result.data.filter(sc => sc.status === 'draft').length;
      setActiveFabrics(active);
      setDraftFabrics(draft);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load fabrics',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, [filters.status, searchTerm]);

  useEffect(() => {
    fetchFabrics();
  }, [fetchFabrics]);

  const filteredFabrics = useMemo(() => {
    return fabrics;
  }, [fabrics]);

  // Pagination
  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } = usePagination({
    totalItems: filteredFabrics.length,
    itemsPerPage: 10,
  });

  const paginatedFabrics = filteredFabrics.slice(startIndex, endIndex);

  // Handlers
  const handleView = (id: string) => {
    router.push(`/attributes/fabrics/${id}`);
  };

  const handleEdit = (id: string) => {
    router.push(`/attributes/fabrics/${id}/edit`);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete Size Chart',
      html: `Are you sure you want to delete <strong>${name}</strong>?`,
      text: 'This action cannot be undone.',
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        const result = await fabricsService.deleteFabric(id);
        if (result.success) {
          await successDialog('Deleted!', `${name} has been deleted successfully.`);
          fetchFabrics();
        } else {
          Swal.fire({
            title: 'Error!',
            text: result.error || 'Failed to delete size chart',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      } catch (error: any) {
        Swal.fire({
          title: 'Error!',
          text: error.message || 'Failed to delete size chart',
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
        const result = await fabricsService.updateFabric(id, { status: newStatus });
        if (result.success) {
          await successDialog('Updated!', `${name} status has been updated to ${newStatus}`);
          fetchFabrics();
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
        title="Fabrics"
        description="Manage product fabrics and measurements"
        actions={
          <Button onClick={() => router.push('/attributes/fabrics/create')}>
            <Plus className="w-4 h-4 mr-2" />
            Add Size Chart
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Total Fabrics</div>
          <div className="text-2xl font-bold mt-1">{totalFabrics}</div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Active</div>
          <div className="text-2xl font-bold mt-1 text-green-600">
            {activeFabrics}
          </div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Draft</div>
          <div className="text-2xl font-bold mt-1 text-yellow-600">
            {draftFabrics}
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
                placeholder="Search fabrics..."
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
                <TableHead>
                  <div className="flex items-center gap-2">
                    <Shirt className="h-4 w-4" />
                    Name
                  </div>
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedFabrics.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3}>
                    <EmptyState
                      icon="search"
                      title="No fabrics found"
                      description="Try adjusting your search or filters"
                      action={{
                        label: 'Add Fabric',
                        onClick: () => router.push('/attributes/fabrics/create'),
                      }}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                paginatedFabrics.map((fabric) => (
                  <TableRow key={fabric.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{fabric.name}</div>
                        <div className="text-sm text-muted-foreground">{fabric.slug}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={fabric.status} onValueChange={(value) => handleStatusChange(fabric.id, fabric.name, value)}>
                        <SelectTrigger className="w-28 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleView(fabric.id)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(fabric.id)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(fabric.id, fabric.name)}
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
          totalItems={filteredFabrics.length}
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
