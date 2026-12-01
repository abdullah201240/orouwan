'use client';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { usePagination } from '@/hooks/usePagination';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Download, Loader2 } from 'lucide-react';
import { productsService } from '@/services/products.service';
import { stockService } from '@/services/stock.service';

interface ProductReport {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  totalStock: number;
  status: string;
}

export default function ProductReportsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [products, setProducts] = useState<ProductReport[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const [result, stockResult] = await Promise.all([
          productsService.getAll({ limit: 100 }),
          stockService.getAll({ limit: 200 }),
        ]);
        
        const stockMap = new Map();
        (stockResult.stockItems || []).forEach((item: any) => {
          stockMap.set(item.productId, (stockMap.get(item.productId) || 0) + (item.stock || 0));
        });

        const formatted: ProductReport[] = (result.data || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.variants?.[0]?.inventory?.[0]?.sku || 'N/A',
          price: p.price || 0,
          totalStock: stockMap.get(p.id) || 0,
          status: p.status || 'draft',
        }));
        
        setProducts(formatted);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let result = products;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(search) || 
        p.sku.toLowerCase().includes(search)
      );
    }
    return result;
  }, [products, searchTerm]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } =
    usePagination({ totalItems: filteredProducts.length, itemsPerPage: 10 });

  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  const formatPrice = (price: number) => `৳ ${price.toLocaleString('en-BD')}`;
  const totalStock = products.reduce((sum, p) => sum + p.totalStock, 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Product Reports" description="Analyze product performance and inventory" actions={<Button><Download className="w-4 h-4 mr-2" />Export Report</Button>} />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Products</div><div className="text-2xl font-bold mt-1">{products.length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Stock</div><div className="text-2xl font-bold mt-1">{totalStock.toLocaleString()}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Active Products</div><div className="text-2xl font-bold mt-1">{products.filter(p => p.status === 'active').length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Draft Products</div><div className="text-2xl font-bold mt-1">{products.filter(p => p.status === 'draft').length}</div></div>
      </div>

      <div className="bg-card border rounded-lg p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or SKU..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No products found
                </TableCell>
              </TableRow>
            ) : (
              paginatedProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="font-mono text-sm"><Badge variant="secondary">{product.sku}</Badge></TableCell>
                  <TableCell className="font-semibold">{formatPrice(product.price)}</TableCell>
                  <TableCell>
                    <Badge className={product.totalStock === 0 ? 'bg-red-100 text-red-800' : product.totalStock < 10 ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}>
                      {product.totalStock} units
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.status === 'active' ? 'default' : 'outline'}>
                      {product.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredProducts.length} startIndex={startIndex} endIndex={endIndex} itemsPerPage={itemsPerPage} onPageChange={goToPage} onItemsPerPageChange={setItemsPerPage} getPageNumbers={getPageNumbers} />
    </div>
  );
}