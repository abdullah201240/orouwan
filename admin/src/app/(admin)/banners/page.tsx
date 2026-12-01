'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getBanners, deleteBanner, updateBanner } from '@/services/banners.service';
import type { Banner, BannerType, BannerStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Edit, Trash2, Image as ImageIcon, Link2, ExternalLink } from 'lucide-react';
import Swal from 'sweetalert2';

export default function BannersPage() {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedBanners, setSelectedBanners] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<BannerType | 'all'>('all');

  const handleFilterChange = (type: BannerType | 'all') => {
    setFilterType(type);
    setCurrentPage(1); // Reset to first page when changing filter
    setSelectedBanners(new Set()); // Clear selection when changing filter
  };

  // Fetch banners when page or filter changes
  useEffect(() => {
    let isMounted = true;

    const loadBanners = async () => {
      // Show full loader only on initial mount when no data exists
      const isFirstLoad = banners.length === 0;
      
      if (isFirstLoad) {
        setLoading(true);
      } else {
        setTableLoading(true);
      }

      try {
        const response = await getBanners({
          page: currentPage,
          limit: 10,
          sortBy: 'sortOrder',
          sortOrder: 'asc',
          ...(filterType !== 'all' ? { type: filterType } : {}),
        });
        
        if (isMounted) {
          setBanners(response.data || []);
          setTotalPages(response.meta?.totalPages || 1);
          setTotal(response.meta?.total || 0);
          setLoading(false);
          setTableLoading(false);
        }
      } catch {
        if (isMounted) {
          setLoading(false);
          setTableLoading(false);
        }
      }
    };

    loadBanners();

    return () => {
      isMounted = false;
    };
  }, [banners.length, currentPage, filterType]);

  const handleDelete = async (id: string, title: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    
    const result = await Swal.fire({
      title: 'Delete Banner?',
      text: `Are you sure you want to delete "${title}"? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      try {
        await deleteBanner(id);
        Swal.fire({
          title: 'Deleted!',
          text: 'Banner has been deleted successfully.',
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
        
        // Remove deleted banner from state
        setBanners(prev => prev.filter(b => b.id !== id));
        setSelectedBanners(prev => {
          const newSet = new Set(prev);
          newSet.delete(id);
          return newSet;
        });
        
        // Update total count
        setTotal(prev => prev - 1);
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to delete banner.',
          icon: 'error',
          confirmButtonColor: '#2563eb',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  const handleBatchDelete = async () => {
    if (selectedBanners.size === 0) return;

    const isDark = document.documentElement.classList.contains('dark');
    
    const result = await Swal.fire({
      title: 'Delete Multiple Banners?',
      text: `Are you sure you want to delete ${selectedBanners.size} banner(s)? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: `Yes, delete ${selectedBanners.size} banner(s)!`,
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      try {
        // Delete banners sequentially to avoid overwhelming the server
        for (const id of selectedBanners) {
          await deleteBanner(id);
        }
        
        Swal.fire({
          title: 'Deleted!',
          text: `${selectedBanners.size} banner(s) have been deleted successfully.`,
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
        
        // Remove deleted banners from state
        setBanners(prev => prev.filter(b => !selectedBanners.has(b.id)));
        setSelectedBanners(new Set());
        
        // Update total count
        setTotal(prev => Math.max(0, prev - selectedBanners.size));
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to delete banners.',
          icon: 'error',
          confirmButtonColor: '#2563eb',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  const toggleSelectBanner = (id: string) => {
    setSelectedBanners(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedBanners.size === banners.length) {
      setSelectedBanners(new Set());
    } else {
      setSelectedBanners(new Set(banners.map(b => b.id)));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 hover:bg-green-100';
      case 'inactive':
        return 'bg-red-100 text-red-800 hover:bg-red-100';
      default:
        return 'bg-red-100 text-red-800 hover:bg-red-100';
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const isDark = document.documentElement.classList.contains('dark');

    try {
      await updateBanner(id, { status: newStatus as BannerStatus });
      
      setBanners(prev => prev.map(b => 
        b.id === id ? { ...b, status: newStatus as BannerStatus } : b
      ));
      
      Swal.fire({
        title: 'Status Updated',
        text: `Banner is now ${newStatus}`,
        icon: 'success',
        timer: 1500,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to update status.',
        icon: 'error',
        confirmButtonColor: '#2563eb',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading banners...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Banners</h1>
          <p className="text-muted-foreground mt-1">
            Manage hero banners and top scrolling marquee content
          </p>
        </div>
        <Button onClick={() => router.push('/banners/create')}>
          <Plus className="h-4 w-4 mr-2" />
          Add Banner
        </Button>
      </div>

      {/* Type Filter */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleFilterChange('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            filterType === 'all'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border hover:bg-muted'
          }`}
        >
          All Banners
        </button>
        <button
          onClick={() => handleFilterChange('hero')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            filterType === 'hero'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border hover:bg-muted'
          }`}
        >
          Hero Banners
        </button>
        <button
          onClick={() => handleFilterChange('top')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            filterType === 'top'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border hover:bg-muted'
          }`}
        >
          Top Banners
        </button>
      </div>

      {/* Batch Actions */}
      {selectedBanners.size > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
          <span className="text-sm font-medium">
            {selectedBanners.size} banner(s) selected
          </span>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleBatchDelete}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Selected
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedBanners(new Set())}
          >
            Clear Selection
          </Button>
        </div>
      )}

      <div className="rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-sm w-12">
                  <Checkbox
                    checked={selectedBanners.size === banners.length && banners.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                </th>
                <th className="text-left py-3 px-4 font-semibold text-sm">Type</th>
                <th className="text-left py-3 px-4 font-semibold text-sm">
                  {filterType === 'top' ? 'Text' : filterType === 'hero' ? 'Image' : 'Preview'}
                </th>
                <th className="text-left py-3 px-4 font-semibold text-sm">
                  {filterType === 'top' ? 'Link' : filterType === 'hero' ? 'Subtitle' : 'Text/Subtitle'}
                </th>
                <th className="text-left py-3 px-4 font-semibold text-sm">
                  {filterType === 'top' ? '-' : filterType === 'hero' ? 'Button' : 'CTA/Link'}
                </th>
                <th className="text-left py-3 px-4 font-semibold text-sm">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-sm">Sort</th>
                <th className="text-right py-3 px-4 font-semibold text-sm">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tableLoading ? (
                // Skeleton loading rows
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4"><div className="h-4 w-4 bg-muted rounded" /></td>
                    <td className="py-3 px-4"><div className="h-5 w-12 bg-muted rounded-full" /></td>
                    <td className="py-3 px-4"><div className="h-10 w-16 bg-muted rounded" /></td>
                    <td className="py-3 px-4"><div className="h-4 w-32 bg-muted rounded" /></td>
                    <td className="py-3 px-4"><div className="h-4 w-24 bg-muted rounded" /></td>
                    <td className="py-3 px-4"><div className="h-5 w-16 bg-muted rounded-full" /></td>
                    <td className="py-3 px-4"><div className="h-4 w-8 bg-muted rounded" /></td>
                    <td className="py-3 px-4"><div className="flex justify-end gap-2"><div className="h-8 w-8 bg-muted rounded" /><div className="h-8 w-8 bg-muted rounded" /></div></td>
                  </tr>
                ))
              ) : (
                banners.map((banner) => (
                  <tr key={banner.id} className={`hover:bg-muted/30 transition-colors ${selectedBanners.has(banner.id) ? 'bg-primary/5' : ''}`}>
                  <td className="py-3 px-4">
                    <Checkbox
                      checked={selectedBanners.has(banner.id)}
                      onCheckedChange={() => toggleSelectBanner(banner.id)}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <Badge className={banner.type === 'hero' ? 'bg-purple-100 text-purple-800' : 'bg-orange-100 text-orange-800'}>
                      {banner.type === 'hero' ? 'Hero' : 'Top'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    {filterType === 'hero' ? (
                      banner.image ? (
                        <div className="relative w-16 h-10 rounded overflow-hidden bg-muted">
                          <Image src={banner.image} alt={banner.title} fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-16 h-10 rounded bg-muted flex items-center justify-center">
                          <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )
                    ) : filterType === 'top' ? (
                      <div className="w-20 px-2 py-1 rounded bg-black text-white text-xs font-medium truncate max-w-25">
                        {banner.title || 'No text'}
                      </div>
                    ) : (
                      banner.type === 'hero' ? (
                        banner.image ? (
                          <div className="relative w-16 h-10 rounded overflow-hidden bg-muted">
                            <Image src={banner.image} alt={banner.title} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-16 h-10 rounded bg-muted flex items-center justify-center">
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )
                      ) : (
                        <div className="w-20 px-2 py-1 rounded bg-black text-white text-xs font-medium truncate max-w-25">
                          {banner.title || 'No text'}
                        </div>
                      )
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {filterType === 'top' ? (
                      <span className="font-medium">{banner.title || '-'}</span>
                    ) : filterType === 'hero' ? (
                      <span className="text-muted-foreground">{banner.subtitle || '-'}</span>
                    ) : (
                      banner.type === 'top' ? (
                        <span className="font-medium">{banner.title || '-'}</span>
                      ) : (
                        <span className="text-muted-foreground">{banner.subtitle || '-'}</span>
                      )
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm">
                    {filterType === 'top' ? (
                      banner.primaryLink ? (
                        <div className="flex items-center gap-1 max-w-30">
                          <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="truncate">{banner.primaryLink}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )
                    ) : filterType === 'hero' ? (
                      banner.primaryLabel ? (
                        <div className="flex items-center gap-1">
                          <span>{banner.primaryLabel}</span>
                          <ExternalLink className="h-3 w-3 text-muted-foreground" />
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )
                    ) : (
                      banner.type === 'top' ? (
                        banner.primaryLink ? (
                          <div className="flex items-center gap-1 max-w-30">
                            <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span className="truncate">{banner.primaryLink}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )
                      ) : (
                        banner.primaryLabel ? (
                          <div className="flex items-center gap-1">
                            <span>{banner.primaryLabel}</span>
                            <ExternalLink className="h-3 w-3 text-muted-foreground" />
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )
                      )
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Select
                      value={banner.status}
                      onValueChange={(value) => handleStatusChange(banner.id, value)}
                    >
                      <SelectTrigger className={`h-7 w-24 ${getStatusColor(banner.status)} border-0`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="py-3 px-4 text-sm">{banner.sortOrder}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/banners/${banner.id}/edit`)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(banner.id, banner.title)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>

        {banners.length === 0 && (
          <div className="text-center py-12">
            <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No banners yet</h3>
            <p className="text-muted-foreground mb-4">
              Create hero banners for homepage or top marquee banners for scrolling text
            </p>
            <Button onClick={() => router.push('/banners/create')}>
              <Plus className="h-4 w-4 mr-2" />
              Create Banner
            </Button>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-sm text-muted-foreground">
              Showing {((currentPage - 1) * 10) + 1} to {Math.min(currentPage * 10, total)} of {total} results
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
