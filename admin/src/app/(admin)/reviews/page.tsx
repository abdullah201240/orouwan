"use client";
import { useState, useMemo, useEffect } from 'react';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Star, Search, Edit, Trash2, Eye, List, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { useSorting } from '@/hooks/useSorting';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import { apiClient } from '@/services/api';
import Swal from 'sweetalert2';

interface Review {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export default function ReviewsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  
  const { filters, setFilter } = useFilters({
    initialFilters: {
      status: 'all',
    },
  });

  const { sortBy, sortOrder } = useSorting<'createdAt' | 'rating' | 'status'>();

  useEffect(() => {
    const fetchReviews = async () => {
      setIsLoading(true);
      try {
        const response = await apiClient.get('/reviews', { limit: 100 });
        const data = response.data as { reviews?: Review[] } | Review[];
        
        const formatted: Review[] = Array.isArray(data) 
          ? data 
          : (data.reviews || []);
        
        setReviews(formatted);
      } catch (error) {
        setReviews([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReviews();
  }, []);

  const filteredReviews = useMemo(() => {
    let result = reviews;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        r =>
          r.productName.toLowerCase().includes(search) ||
          r.customerName.toLowerCase().includes(search) ||
          r.comment.toLowerCase().includes(search)
      );
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter(r => r.status === filters.status);
    }

    if (sortBy) {
      const order = sortOrder === 'desc' ? -1 : 1;
      result = [...result].sort((a, b) => {
        if (sortBy === 'createdAt') {
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order;
        } else if (sortBy === 'rating') {
          return (a.rating - b.rating) * order;
        } else {
          return a.status.localeCompare(b.status) * order;
        }
      });
    }

    return result;
  }, [reviews, searchTerm, filters.status, sortBy, sortOrder]);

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
    totalItems: filteredReviews.length,
    itemsPerPage: 10,
  });

  const paginatedReviews = filteredReviews.slice(startIndex, endIndex);

  const renderStars = (rating: number) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const handleStatusChange = async (id: string, productName: string, newStatus: string) => {
    const confirmed = await confirmDialog({
      title: 'Update Status',
      html: `Change status for review of <strong>${productName}</strong>?`,
      icon: 'question',
      confirmColor: '#2563eb',
    });

    if (confirmed) {
      try {
        await apiClient.patch(`/reviews/${id}`, { status: newStatus });
        setReviews(prev => prev.map(r => r.id === id ? { ...r, status: newStatus as 'pending' | 'approved' | 'rejected' } : r));
        await successDialog('Updated!', `Review status has been updated to ${newStatus}`);
      } catch (error) {
        Swal.fire({
          title: 'Error',
          text: 'Failed to update review status',
          icon: 'error',
          timer: 3000,
          timerProgressBar: true,
          showConfirmButton: false,
        });
      }
    }
  };

  const handleDelete = async (id: string, productName: string) => {
    const confirmed = await confirmDialog({
      title: 'Are you sure?',
      html: `You are about to delete review for <strong>${productName}</strong>.<br/>This action cannot be undone!`,
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        await apiClient.delete(`/reviews/${id}`);
        setReviews(prev => prev.filter(r => r.id !== id));
        await successDialog('Deleted!', 'Review has been deleted successfully');
      } catch (error) {
      }
    }
  };

  const avgRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KPICard title="Total Reviews" value={reviews.length} trend="up" icon={Star} description="All reviews" />
        <KPICard title="Pending" value={reviews.filter(r => r.status === 'pending').length} trend="neutral" icon={List} description="Pending reviews" />
        <KPICard title="Approved" value={reviews.filter(r => r.status === 'approved').length} trend="up" icon={Star} description="Approved reviews" />
        <KPICard title="Avg Rating" value={`${avgRating}★`} trend="up" icon={Star} description="Average rating" />
      </div>

      <PageHeader
        title="Reviews"
        description="Manage customer product reviews"
      />

      <div className="rounded-xl bg-card border border-border/50 p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search reviews..."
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
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground ml-auto">
            {filteredReviews.length} review(s)
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-card border border-border/50">
        <div className="overflow-x-auto">
          {paginatedReviews.length > 0 ? (
            <table className="w-full min-w-200">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Product</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell">Customer</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Rating</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">Comment</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">Date</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedReviews.map((review) => (
                  <tr key={review.id} className="border-t hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium">{review.productName}</p>
                    </td>
                    <td className="py-3 px-4 text-sm hidden md:table-cell">{review.customerName}</td>
                    <td className="py-3 px-4">
                      <span className="text-yellow-500 text-sm">{renderStars(review.rating)}</span>
                    </td>
                    <td className="py-3 px-4 text-sm hidden lg:table-cell">
                      <p className="truncate max-w-xs">{review.comment}</p>
                    </td>
                    <td className="py-3 px-4">
                      <Select value={review.status} onValueChange={(value) => handleStatusChange(review.id, review.productName, value)}>
                        <SelectTrigger className="w-30 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground hidden xl:table-cell">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(review.id, review.productName)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon="search"
              title="No reviews found"
              description={reviews.length === 0 ? "Reviews will appear here once customers submit them" : "Try adjusting your search or filters"}
            />
          )}
        </div>

        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredReviews.length}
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