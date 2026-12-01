'use client';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { usePagination } from '@/hooks/usePagination';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Download, Loader2, Package, TrendingUp } from 'lucide-react';
import { stockService } from '@/services/stock.service';

interface StockReport {
  id: string;
  productName: string;
  sku: string;
  quantity: number;
  value: number;
}

export default function SalesReportsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [stockData, setStockData] = useState<StockReport[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const result = await stockService.getInventoryValue();
        
        const formatted: StockReport[] = result.items || [];
        setStockData(formatted);
      } catch (error) {
        setStockData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    let result = stockData;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(row => 
        row.productName.toLowerCase().includes(search) || 
        row.sku.toLowerCase().includes(search)
      );
    }
    return result;
  }, [stockData, searchTerm]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } =
    usePagination({ totalItems: filteredData.length, itemsPerPage: 10 });

  const paginatedData = filteredData.slice(startIndex, endIndex);

  const formatPrice = (price: number) => `৳ ${price.toLocaleString('en-BD')}`;
  const totalQuantity = stockData.reduce((s, r) => s + r.quantity, 0);
  const totalValue = stockData.reduce((s, r) => s + r.value, 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Inventory Reports" description="Track inventory value and stock status" actions={<Button><Download className="w-4 h-4 mr-2" />Export Report</Button>} />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Items</div><div className="text-2xl font-bold mt-1">{stockData.length}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Quantity</div><div className="text-2xl font-bold mt-1">{totalQuantity.toLocaleString()}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Total Value</div><div className="text-2xl font-bold mt-1">{formatPrice(totalValue)}</div></div>
        <div className="p-4 bg-card border rounded-lg"><div className="text-sm text-muted-foreground">Avg Value/Item</div><div className="text-2xl font-bold mt-1">{stockData.length > 0 ? formatPrice(Math.round(totalValue / stockData.length)) : '৳ 0'}</div></div>
      </div>

      <div className="bg-card border rounded-lg p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by product or SKU..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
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
              <TableHead>Quantity</TableHead>
              <TableHead>Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  No inventory data found
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((item) => (
                <TableRow key={item.id || item.sku}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                  <TableCell><span className="font-semibold">{item.quantity}</span> units</TableCell>
                  <TableCell className="font-semibold">{formatPrice(item.value)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredData.length} startIndex={startIndex} endIndex={endIndex} itemsPerPage={itemsPerPage} onPageChange={goToPage} onItemsPerPageChange={setItemsPerPage} getPageNumbers={getPageNumbers} />
    </div>
  );
}