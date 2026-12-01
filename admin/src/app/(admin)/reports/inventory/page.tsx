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
import { stockService } from '@/services/stock.service';

interface InventoryReport {
  id: string;
  sku: string;
  productName: string;
  productId: string;
  categoryName: string;
  colorName: string;
  size: string;
  quantity: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
}

export default function InventoryReportsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryReport[]>([]);

  useEffect(() => {
    const fetchInventory = async () => {
      setIsLoading(true);
      try {
        const result = await stockService.getAll({ limit: 100 });
        
        const formatted: InventoryReport[] = (result.stockItems || []).map((item: any) => ({
          id: item.id,
          sku: item.sku || 'N/A',
          productName: item.productName || 'Unknown Product',
          productId: item.productId,
          categoryName: item.categoryName || 'N/A',
          colorName: item.colorName || 'N/A',
          size: item.size || 'N/A',
          quantity: item.stock || 0,
          status: item.status || (item.stock > 10 ? 'in-stock' : item.stock > 0 ? 'low-stock' : 'out-of-stock'),
        }));
        
        setInventory(formatted);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    fetchInventory();
  }, []);

  const filteredInventory = useMemo(() => {
    let result = inventory;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(item => 
        item.sku.toLowerCase().includes(search) || 
        item.productName.toLowerCase().includes(search)
      );
    }
    return result;
  }, [inventory, searchTerm]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } =
    usePagination({ totalItems: filteredInventory.length, itemsPerPage: 10 });

  const paginatedInventory = filteredInventory.slice(startIndex, endIndex);

  const getStatusBadge = (status: string) => {
    const config: Record<string, string> = {
      'in-stock': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      'low-stock': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
      'out-of-stock': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    };
    return config[status] || 'bg-gray-100 text-gray-800';
  };

  const getStockLevel = (quantity: number) => {
    if (quantity === 0) return 'Out of Stock';
    if (quantity <= 10) return 'Low Stock';
    return 'In Stock';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Inventory Reports" description="Monitor stock levels and inventory status" actions={<Button><Download className="w-4 h-4 mr-2" />Export Report</Button>} />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Products</div><div className="text-2xl font-bold mt-1">{inventory.length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">In Stock</div><div className="text-2xl font-bold mt-1 text-green-600">{inventory.filter(i => i.status === 'in-stock').length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Low Stock</div><div className="text-2xl font-bold mt-1 text-yellow-600">{inventory.filter(i => i.status === 'low-stock').length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Out of Stock</div><div className="text-2xl font-bold mt-1 text-red-600">{inventory.filter(i => i.status === 'out-of-stock').length}</div></div>
      </div>

      <div className="bg-card border rounded-lg p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by SKU or product..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Color</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Stock Level</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedInventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No inventory data found
                </TableCell>
              </TableRow>
            ) : (
              paginatedInventory.map((item) => (
                <TableRow key={item.id || item.sku}>
                  <TableCell className="font-mono font-bold">{item.sku}</TableCell>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>{item.categoryName}</TableCell>
                  <TableCell>{item.colorName}</TableCell>
                  <TableCell>{item.size}</TableCell>
                  <TableCell><Badge variant="secondary">{item.quantity} units</Badge></TableCell>
                  <TableCell><Badge className={getStatusBadge(item.status)}>{getStockLevel(item.quantity)}</Badge></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredInventory.length} startIndex={startIndex} endIndex={endIndex} itemsPerPage={itemsPerPage} onPageChange={goToPage} onItemsPerPageChange={setItemsPerPage} getPageNumbers={getPageNumbers} />
    </div>
  );
}