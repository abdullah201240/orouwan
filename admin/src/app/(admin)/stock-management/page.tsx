"use client";
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { stockService } from '@/services/stock.service';
import { categoriesService } from '@/services/categories.service';
import Swal from 'sweetalert2';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Package, Plus, Search, Edit, Trash2, Eye, AlertTriangle, Filter, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export default function StockManagementPage() {
  const router = useRouter();
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Fetch stock data from API with pagination
  useEffect(() => {
    const fetchStock = async () => {
      try {
        setLoading(true);
        const [stockResponse, statsResponse, categoriesResponse] = await Promise.all([
          stockService.getAll({ 
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm || undefined,
            status: (statusFilter !== 'all' ? statusFilter : undefined) as 'in-stock' | 'low-stock' | 'out-of-stock' | undefined,
            categoryId: categoryFilter !== 'all' ? categoryFilter : undefined,
          }),
          stockService.getStats(),
          categoriesService.getCategories({ limit: 100 })
        ]);
        setStockItems(stockResponse.stockItems);
        setTotalItems(stockResponse.total);
        setTotalPages(stockResponse.totalPages);
        setStats(statsResponse);
        setCategories(categoriesResponse.data || []);
      } catch (error) {
        Swal.fire({
          title: 'Error',
          text: 'Failed to load stock data',
          icon: 'error',
          timer: 3000
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStock();
  }, [currentPage, itemsPerPage, searchTerm, categoryFilter, statusFilter]);

  const formatCurrency = (amount: number) => {
    return `৳ ${amount.toLocaleString('en-BD')}`;
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'in-stock': return 'default';
      case 'low-stock': return 'secondary';
      case 'out-of-stock': return 'destructive';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'in-stock': return 'In Stock';
      case 'low-stock': return 'Low Stock';
      case 'out-of-stock': return 'Out of Stock';
      default: return status;
    }
  };

  const handleFilterChange = <T,>(setter: (value: T) => void, value: T) => {
    setter(value);
    setCurrentPage(1); // Reset to first page on filter change
  };

  const handleDelete = async (stockId: string, productName: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: 'Are you sure?',
      html: `Delete <strong>${productName}</strong> from stock? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      Swal.fire({
        title: 'Deleted!',
        text: `${productName} has been removed from stock`,
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    }
  };

  // Use stats from API if available, otherwise calculate from stockItems
  const totalStockValue = stats?.totalValue || stockItems.reduce((sum, item) => sum + (item.totalValue || 0), 0);
  const inStockCount = stats?.inStockItems || stockItems.filter(i => i.status === 'in-stock').length;
  const lowStockCount = stats?.lowStockItems || stockItems.filter(i => i.status === 'low-stock').length;
  const outOfStockCount = stats?.outOfStockItems || stockItems.filter(i => i.status === 'out-of-stock').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 mx-auto mb-4 text-primary animate-spin" />
          <p className="text-muted-foreground">Loading stock data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stock Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your inventory and stock levels
          </p>
        </div>
        <Button onClick={() => router.push('/stock-management/add')} className="min-w-40">
          <Plus className="h-4 w-4 mr-2" />
          Add Stock
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
        <KPICard
          title="In Stock"
          value={inStockCount.toString()}
          change="+3"
          trend="up"
          icon={Package}
          description="items available"
        />
        <KPICard
          title="Low Stock"
          value={lowStockCount.toString()}
          change="-1"
          trend="down"
          icon={AlertTriangle}
          description="needs reorder"
        />
        <KPICard
          title="Out of Stock"
          value={outOfStockCount.toString()}
          change="0"
          trend="neutral"
          icon={TrendingDown}
          description="unavailable"
        />
      </div>

      {/* Stock Table */}
      <div className="rounded-lg bg-muted/30 p-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:flex-1">
            <div className="relative w-full sm:flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" placeholder="Search stock..." value={searchTerm} onChange={(e) => handleFilterChange(setSearchTerm, e.target.value)} className="pl-10 border-0 bg-background/50" />
            </div>
            <Select value={categoryFilter} onValueChange={(value) => handleFilterChange(setCategoryFilter, value)}>
              <SelectTrigger className="w-full sm:w-[160px] border-0 bg-background/50">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(value) => handleFilterChange(setStatusFilter, value)}>
              <SelectTrigger className="w-full sm:w-[160px] border-0 bg-background/50">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="in-stock">In Stock</SelectItem>
                <SelectItem value="low-stock">Low Stock</SelectItem>
                <SelectItem value="out-of-stock">Out of Stock</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{totalItems} total items</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-muted/30">
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stock ID</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Product</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden md:table-cell">SKU</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden lg:table-cell">Category</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity</th>
                <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden lg:table-cell">Status</th>
                <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stockItems.map((item) => {
                const quantity = item.stock || 0;
                const isLowStock = item.status === 'low-stock';
                const isOutOfStock = item.status === 'out-of-stock';
                
                return (
                  <tr key={item.id} className="border-b border-muted/20 hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4">
                      <code className="text-sm font-mono font-semibold">{String(item.id || '').slice(0, 8)}...</code>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium">{item.productName || 'N/A'}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="h-3 w-3 rounded-full border" style={{ backgroundColor: item.colorHex || '#000000' }} />
                          <span className="text-xs text-muted-foreground">{item.colorName || 'N/A'} / {item.size}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <code className="text-xs bg-muted/50 px-2 py-1 rounded">{item.sku}</code>
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell">
                      <Badge variant="outline" className="text-xs">{item.categoryName || 'N/A'}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className={`text-sm font-semibold ${isOutOfStock ? 'text-red-600' : isLowStock ? 'text-yellow-600' : ''}`}>
                          {quantity} units
                        </p>
                        {isLowStock && (
                          <p className="text-xs text-yellow-600 mt-0.5">Low Stock</p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={getStatusVariant(item.status)}>
                        {getStatusText(item.status)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/stock-management/${item.id}`)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/stock-management/${item.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(item.id, item.productName)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 pt-4 border-t border-muted/30">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Show</span>
              <Select value={itemsPerPage.toString()} onValueChange={(value) => handleFilterChange(setItemsPerPage, parseInt(value))}>
                <SelectTrigger className="w-[70px] h-8 border-0 bg-background/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-muted-foreground">per page</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
