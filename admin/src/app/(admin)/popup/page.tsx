'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { usePagination } from '@/hooks/usePagination';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Edit, Trash2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { getPopups, deletePopup, updatePopup } from '@/services/popup.service';
import type { Popup } from '@/types';

export default function PopupManagementPage() {
  const router = useRouter();
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);
  const [enabledCount, setEnabledCount] = useState(0);
  const [disabledCount, setDisabledCount] = useState(0);

  // Fetch popups
  const fetchPopups = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getPopups({
        page: 1,
        limit: 100,
      });
      
      setPopups(response.data || []);
      
      const enabled = response.data.filter(p => p.enabled).length;
      const disabled = response.data.filter(p => !p.enabled).length;
      setEnabledCount(enabled);
      setDisabledCount(disabled);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load popups',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPopups();
  }, [fetchPopups]);

  const filteredPopups = useMemo(() => {
    return popups;
  }, [popups]);

  // Pagination
  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } = usePagination({
    totalItems: filteredPopups.length,
    itemsPerPage: 10,
  });

  const paginatedPopups = filteredPopups.slice(startIndex, endIndex);

  // Handlers
  const handleEdit = (id: string) => {
    router.push(`/popup/${id}/edit`);
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete Popup?',
      text: `Are you sure you want to delete "${title}"? This action cannot be undone.`,
      confirmText: 'Yes, delete it!',
      cancelText: 'Cancel',
    });

    if (confirmed) {
      try {
        await deletePopup(id);
        await successDialog('Deleted!', 'Popup has been deleted successfully.');
        
        setPopups(prev => prev.filter(p => p.id !== id));
        fetchPopups();
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to delete popup.',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  const handleToggleEnabled = async (id: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    
    const confirmed = await confirmDialog({
      title: 'Update Status',
      text: `Turn ${newStatus ? 'ON' : 'OFF'} this popup? ${newStatus ? 'Other popups will be disabled.' : ''}`,
      icon: 'question',
      confirmText: 'Yes, update',
      cancelText: 'Cancel',
      confirmColor: '#2563eb',
    });

    if (confirmed) {
      try {
        await updatePopup(id, { enabled: newStatus });
        
        setPopups(prev => prev.map(p => 
          p.id === id ? { ...p, enabled: newStatus } : p
        ));
        
        await successDialog('Updated!', `Popup is now ${newStatus ? 'enabled' : 'disabled'}`);
        fetchPopups();
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to update status.',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading popups...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promotional Popups"
        description="Manage promotional popups displayed on website entry"
        actions={[
          <Button key="add" onClick={() => router.push('/popup/create')}>
            <Plus className="h-4 w-4 mr-2" />
            Add Popup
          </Button>,
        ]}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Total Popups</div>
          <div className="text-2xl font-bold mt-1">{popups.length}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Enabled</div>
          <div className="text-2xl font-bold mt-1 text-green-600">{enabledCount}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Disabled</div>
          <div className="text-2xl font-bold mt-1 text-muted-foreground">{disabledCount}</div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Preview</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Description</TableHead>
              <TableHead className="w-[120px]">Status</TableHead>
              <TableHead className="w-[120px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedPopups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No popups found.
                </TableCell>
              </TableRow>
            ) : (
              paginatedPopups.map((popup) => (
                <TableRow key={popup.id}>
                  <TableCell>
                    {popup.image ? (
                      <div className="relative w-16 h-12 rounded overflow-hidden bg-muted border">
                        <Image src={popup.image} alt={popup.title} fill className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-16 h-12 rounded bg-muted border flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{popup.title}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="max-w-xs truncate text-muted-foreground">
                      {popup.description || '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => handleToggleEnabled(popup.id, popup.enabled)}
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                      title={`Click to ${popup.enabled ? 'disable' : 'enable'}`}
                    >
                      <StatusBadge status={popup.enabled ? 'active' : 'inactive'} />
                    </button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(popup.id)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(popup.id, popup.title)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {filteredPopups.length > 0 && (
          <DataTablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={filteredPopups.length}
            startIndex={startIndex}
            endIndex={endIndex}
            onPageChange={goToPage}
            onItemsPerPageChange={setItemsPerPage}
            getPageNumbers={getPageNumbers}
          />
        )}
      </div>

      {/* Empty State */}
      {popups.length === 0 && !loading && (
        <EmptyState
          icon="default"
          title="No popups yet"
          description="Create your first promotional popup to display on website entry"
          action={{
            label: 'Create Popup',
            onClick: () => router.push('/popup/create'),
          }}
        />
      )}
    </div>
  );
}
