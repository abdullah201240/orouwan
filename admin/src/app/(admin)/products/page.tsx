"use client";
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { confirmDialog, successDialog } from '@/components/common/ConfirmDialog';
import KPICard from '@/components/ui/kpi-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Package, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Eye, 
  Download,
  Grid3X3,
  List,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Image from 'next/image';
import { exportProductsToCSV, downloadCSV } from '@/lib/sku-export';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { useDebounce } from '@/hooks/useDebounce';
import { productsService } from '@/services/products.service';
import { categoriesService } from '@/services/categories.service';
import { PRODUCT_STATUS_OPTIONS } from '@/lib/constants';
import type { Product as ProductType, Category } from '@/types/models';
import Swal from 'sweetalert2';

interface ProductFilter {
  status?: string;
  category?: string;
}

interface ProductWithStock extends ProductType {
  totalStock: number;
}

type ViewMode = 'grid' | 'list';

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductWithStock[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 0 });
  
  // KPI Stats
  const [totalProducts, setTotalProducts] = useState(0);
  const [activeProducts, setActiveProducts] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [outOfStockCount, setOutOfStockCount] = useState(0);

  // Debounce search term
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { filters, setFilter } = useFilters<ProductFilter>({
    initialFilters: {
      status: 'all',
      category: 'all',
    },
  });

  const productsWithStock = useMemo(() => 
    (products || []).map(p => ({
      ...p,
      totalStock: (p.variants || []).reduce((sum, v) => 
        sum + (v.inventory || []).reduce((invSum, inv) => invSum + inv.stock, 0), 0
      ),
    })),
    [products]
  );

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
    totalItems: meta.total,
    itemsPerPage: meta.limit,
  });

  const paginatedProducts = productsWithStock;

  // Fetch products from API
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        productsService.getAll({
          search: debouncedSearch || undefined,
          status: filters.status !== 'all' ? filters.status : undefined,
          category: filters.category !== 'all' ? filters.category : undefined,
          page: currentPage,
          limit: itemsPerPage,
        }),
        categoriesService.getCategories({ limit: 100 }),
      ]);
      
      setProducts((productsRes.data || []) as ProductWithStock[]);
      setCategories(categoriesRes.data || []);
      setMeta(productsRes.meta || { total: 0, page: 1, limit: 12, totalPages: 0 });

      // Fetch KPI stats from total database (not just current page)
      if (currentPage === 1 && !debouncedSearch && filters.status === 'all' && filters.category === 'all') {
        const allProductsResponse = await productsService.getAll({
          page: 1,
          limit: 1000, // Fetch all for accurate stats
        });
        
        const allProducts = allProductsResponse.data || [];
        setTotalProducts(allProductsResponse.meta?.total || 0);
        setActiveProducts(allProducts.filter((p: any) => p.status === 'active').length);
        
        const stockCounts = allProducts.map((p: any) => {
          const total = (p.variants || []).reduce((sum: number, v: any) => 
            sum + (v.inventory || []).reduce((invSum: number, inv: any) => invSum + inv.stock, 0), 0
          );
          return { total, id: p.id };
        });
        
        setLowStockCount(stockCounts.filter((s: any) => s.total > 0 && s.total < 10).length);
        setOutOfStockCount(stockCounts.filter((s: any) => s.total === 0).length);
      }
    } catch (error: any) {
      Swal.fire({
        title: 'Error',
        text: error.message || 'Failed to load products',
        icon: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, filters.status, filters.category, currentPage, itemsPerPage]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const formatPrice = (price: number) => `৳ ${price.toLocaleString('en-BD')}`;

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: 'Out of Stock', color: 'text-red-600 bg-red-50 dark:bg-red-950/30' };
    if (stock < 10) return { text: `${stock} left`, color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/30' };
    return { text: `${stock} in stock`, color: 'text-green-600 bg-green-50 dark:bg-green-950/30' };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400';
      case 'draft':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400';
      case 'archived':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const handleDelete = async (productId: string, productName: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete Product',
      html: `Are you sure you want to delete <strong>${productName}</strong>?`,
      text: 'This action cannot be undone.',
      icon: 'warning',
      confirmColor: '#dc2626',
    });

    if (confirmed) {
      try {
        await productsService.delete(productId);
        await successDialog('Deleted!', `${productName} has been deleted successfully.`);
        
        // Optimistic update - remove from list without reload
        setProducts(prev => prev.filter(p => p.id !== productId));
        
        // Refresh data to update counts
        fetchProducts();
      } catch (error: any) {
        Swal.fire({
          title: 'Error!',
          text: error.message || 'Failed to delete product',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    }
  };

  const handleExport = () => {
    try {
      if (products.length === 0) {
        Swal.fire({
          title: 'No Data',
          text: 'No products available to export',
          icon: 'warning',
          confirmButtonColor: '#2563eb',
        });
        return;
      }

      const csvContent = exportProductsToCSV(products);
      downloadCSV(csvContent, `products-${new Date().toISOString().split('T')[0]}`);
      
      Swal.fire({
        title: 'Success!',
        text: `Exported ${products.length} products to CSV`,
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error: any) {
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to export products',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your product catalog"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button onClick={() => router.push('/products/create')}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Products"
          value={totalProducts}
          icon={Package}
          trend="neutral"
        />
        <KPICard
          title="Active Products"
          value={activeProducts}
          icon={CheckCircle}
          trend="up"
        />
        <KPICard
          title="Low Stock"
          value={lowStockCount}
          icon={AlertTriangle}
          trend={lowStockCount > 0 ? 'down' : 'neutral'}
        />
        <KPICard
          title="Out of Stock"
          value={outOfStockCount}
          icon={XCircle}
          trend={outOfStockCount > 0 ? 'down' : 'neutral'}
        />
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl bg-card border border-border/50 p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products, SKUs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-10"
              disabled={isLoading}
            />
          </div>
          
          <div className="flex items-center gap-3">
            <Select value={filters.status} onValueChange={(value) => setFilter('status', value)} disabled={isLoading}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {PRODUCT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={filters.category} onValueChange={(value) => setFilter('category', value)} disabled={isLoading}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center border rounded-lg bg-muted/50">
              <button
                onClick={() => setViewMode('grid')}
                disabled={isLoading}
                className={`p-2 ${viewMode === 'grid' ? 'bg-background text-primary' : 'text-muted-foreground hover:text-foreground'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                disabled={isLoading}
                className={`p-2 ${viewMode === 'list' ? 'bg-background text-primary' : 'text-muted-foreground hover:text-foreground'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            <span className="text-sm text-muted-foreground whitespace-nowrap">
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Loading...
                </span>
              ) : (
                `${meta.total} products`
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Products Grid/List */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/50 bg-card overflow-hidden animate-pulse">
              <div className="aspect-square bg-muted" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
                <div className="h-5 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : paginatedProducts.length === 0 ? (
        <EmptyState
          icon="search"
          title="No products found"
          description="Try adjusting your search or filters"
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {paginatedProducts.map((product) => {
            const stockStatus = getStockStatus(product.totalStock);
            const firstVariant = product.variants?.[0];
            const defaultImage = firstVariant?.images?.[firstVariant.defaultImageIndex || 0]?.imageUrl || firstVariant?.images?.[0]?.imageUrl;
            
            return (
              <div 
                key={product.id} 
                className="group rounded-2xl border border-border/50 bg-card overflow-hidden hover:border-primary/30 hover:shadow-lg transition-all duration-200"
              >
                {/* Image */}
                <div className="relative aspect-square bg-muted overflow-hidden">
                  {defaultImage ? (
                    <Image 
                      src={defaultImage} 
                      alt={product.name} 
                      fill 
                      className="object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="h-12 w-12 text-muted-foreground/30" />
                    </div>
                  )}
                  
                  {/* Status Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide ${getStatusBadge(product.status)}`}>
                      {product.status}
                    </span>
                  </div>

                  {/* Quick Actions */}
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex gap-1">
                      <button
                        onClick={() => router.push(`/products/${product.id}`)}
                        className="p-1.5 rounded-full bg-background/90 backdrop-blur-sm text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => router.push(`/products/${product.id}/edit`)}
                        className="p-1.5 rounded-full bg-background/90 backdrop-blur-sm text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id, product.name)}
                        className="p-1.5 rounded-full bg-background/90 backdrop-blur-sm text-destructive hover:bg-destructive hover:text-white transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                      {String(product.id || '').slice(0, 8)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm truncate" title={product.name}>
                    {product.name}
                  </h3>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-primary">
                      {formatPrice(product.price)}
                    </span>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${stockStatus.color}`}>
                      {stockStatus.text}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{product.category?.name || 'No category'}</span>
                    <span>{(product.variants || []).length} variant{(product.variants || []).length !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="rounded-2xl border border-border/50 bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead className="bg-muted/50 border-b border-border/50">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide hidden lg:table-cell">ID</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide">Product</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide hidden md:table-cell">SKU</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide hidden lg:table-cell">Category</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide">Price</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide">Stock</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wide">Status</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginatedProducts.map((product) => {
                  const stockStatus = getStockStatus(product.totalStock);
                  const firstVariant = product.variants?.[0];
                  const defaultImage = firstVariant?.images?.[firstVariant.defaultImageIndex || 0]?.imageUrl || firstVariant?.images?.[0]?.imageUrl;
                  
                  return (
                    <tr key={product.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <code className="text-xs font-mono text-muted-foreground">
                          {String(product.id || '').slice(0, 8)}
                        </code>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden shrink-0">
                            {defaultImage ? (
                              <Image src={defaultImage} alt={product.name} width={48} height={48} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate max-w-50">{product.name}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-50">{product.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell">
                        <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                          {firstVariant?.inventory?.[0]?.sku || 'No SKU'}
                        </code>
                      </td>
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <span className="text-sm">{product.category?.name || 'N/A'}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-semibold">{formatPrice(product.price)}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${stockStatus.color}`}>
                          {stockStatus.text}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-semibold uppercase ${getStatusBadge(product.status)}`}>
                          {product.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/products/${product.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push(`/products/${product.id}/edit`)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(product.id, product.name)}>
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
        </div>
      )}

      {/* Pagination */}
      {!isLoading && meta.total > itemsPerPage && (
        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={meta.total}
          startIndex={startIndex}
          endIndex={endIndex}
          onPageChange={goToPage}
          onItemsPerPageChange={setItemsPerPage}
          getPageNumbers={getPageNumbers}
        />
      )}
    </div>
  );
}
