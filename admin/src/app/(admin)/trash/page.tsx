'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import KPICard from '@/components/ui/kpi-card';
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
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/services/api';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Search,
  Filter,
  Clock,
  Package,
  Tag,
  Layers,
  Palette,
  Ruler,
  Scissors,
  Loader2,
} from 'lucide-react';
import Swal from 'sweetalert2';

interface TrashItem {
  id: string;
  type: string;
  name: string;
  deletedAt: string;
}

interface TrashResponse {
  items: TrashItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const typeIcons: Record<string, any> = {
  Category: Tag,
  Subcategory: Layers,
  Color: Palette,
  SizeChart: Ruler,
  Fabric: Scissors,
  Product: Package,
};

export default function TrashPage() {
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);
  const [recentItems, setRecentItems] = useState(0);

  const { filters, setFilter } = useFilters({
    initialFilters: {
      type: 'all',
    },
  });

  const fetchTrash = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/trash?page=1&limit=1000');
      const data = response.data as TrashResponse;
      
      setTrashItems(data.items);
      setTotalItems(data.total);

      const products = data.items.filter(i => i.type === 'Product').length;
      const categories = data.items.filter(i => i.type === 'Category').length;
      const recent = data.items.filter(i => {
        const hours = (Date.now() - new Date(i.deletedAt).getTime()) / 3600000;
        return hours < 24;
      }).length;

      setTotalProducts(products);
      setTotalCategories(categories);
      setRecentItems(recent);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load trash items',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const filteredItems = useMemo(() => {
    let result = trashItems;

    if (filters.type && filters.type !== 'all') {
      result = result.filter(item => item.type === filters.type);
    }

    return result;
  }, [trashItems, filters.type]);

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
    totalItems: filteredItems.length,
    itemsPerPage: 10,
  });

  const paginatedItems = filteredItems.slice(startIndex, endIndex);

  const handleRestore = async (type: string, id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: 'Restore Item?',
      html: `Are you sure you want to restore <strong>${name}</strong>?`,
      icon: 'question',
      confirmColor: '#16a34a',
    });

    if (confirmed) {
      try {
        await apiClient.post(`/trash/${type}/${id}/restore`);
        await successDialog('Restored!', `${name} has been restored successfully.`);
        fetchTrash();
      } catch (error: any) {
        Swal.fire({
          title: 'Error!',
          text: error.message || 'Failed to restore item',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  const handlePermanentDelete = async (type: string, id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: '⚠️ Permanent Delete?',
      html: `This will <strong>permanently delete</strong> <strong>${name}</strong> from the database.<br/><br/>
             <span style="color: red;">This action CANNOT be undone!</span>`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      const result = await Swal.fire({
        title: 'Are you absolutely sure?',
        text: 'Type "DELETE" to confirm',
        icon: 'error',
        input: 'text',
        inputAttributes: {
          placeholder: 'Type DELETE here',
        },
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
      });

      if (result.isConfirmed && result.value === 'DELETE') {
        try {
          await apiClient.delete(`/trash/${type}/${id}`);
          await successDialog('Deleted!', `${name} has been permanently removed.`);
          fetchTrash();
        } catch (error: any) {
          Swal.fire({
            title: 'Error!',
            text: error.message || 'Failed to delete item',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      }
    }
  };

  const handleEmptyTrash = async () => {
    const confirmed = await confirmDialog({
      title: '🔥 Empty Entire Trash?',
      html: 'This will <strong>permanently delete ALL items</strong> in the trash.<br/><br/>This action CANNOT be undone!',
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      const result = await Swal.fire({
        title: 'Final confirmation',
        text: 'Type "EMPTY TRASH" to confirm',
        icon: 'error',
        input: 'text',
        inputAttributes: {
          placeholder: 'Type EMPTY TRASH here',
        },
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
      });

      if (result.isConfirmed && result.value === 'EMPTY TRASH') {
        try {
          await apiClient.delete('/trash/empty');
          await successDialog('Emptied!', 'All trash items have been permanently deleted.');
          fetchTrash();
        } catch (error: any) {
          Swal.fire({
            title: 'Error!',
            text: error.message || 'Failed to empty trash',
            icon: 'error',
            confirmButtonColor: '#2563eb',
          });
        }
      }
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Trash"
        description="Manage soft-deleted items. Restore or permanently delete."
        actions={
          <Button
            onClick={handleEmptyTrash}
            disabled={totalItems === 0}
            variant="destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Empty Trash
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Items"
          value={totalItems}
          icon={Trash2}
          trend="down"
        />
        <KPICard
          title="Products"
          value={totalProducts}
          icon={Package}
          trend="neutral"
        />
        <KPICard
          title="Categories"
          value={totalCategories}
          icon={Tag}
          trend="neutral"
        />
        <KPICard
          title="Recent (24h)"
          value={recentItems}
          icon={Clock}
          trend="up"
        />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search by name..."
            className="max-w-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select
            value={filters.type}
            onValueChange={(value) => setFilter('type', value)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Product">Products</SelectItem>
              <SelectItem value="Category">Categories</SelectItem>
              <SelectItem value="Subcategory">Subcategories</SelectItem>
              <SelectItem value="Color">Colors</SelectItem>
              <SelectItem value="SizeChart">Size Charts</SelectItem>
              <SelectItem value="Fabric">Fabrics</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : paginatedItems.length === 0 ? (
          <EmptyState
            icon="default"
            title="Trash is empty"
            description="No soft-deleted items found"
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Deleted At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map((item) => {
                  const Icon = typeIcons[item.type] || Package;
                  return (
                    <TableRow key={`${item.type}-${item.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {timeAgo(item.deletedAt)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{item.type}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(item.deletedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRestore(item.type, item.id, item.name)}
                          >
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Restore
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handlePermanentDelete(item.type, item.id, item.name)}
                          >
                            <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* Pagination */}
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredItems.length}
              itemsPerPage={itemsPerPage}
              startIndex={startIndex}
              endIndex={endIndex}
              onPageChange={goToPage}
              onItemsPerPageChange={setItemsPerPage}
              getPageNumbers={getPageNumbers}
            />
          </>
        )}
      </div>
    </div>
  );
}
