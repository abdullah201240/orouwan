'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { usePagination } from '@/hooks/usePagination';
import { useFilters } from '@/hooks/useFilters';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Search, Filter, TrendingUp, TrendingDown, Edit, Loader2 } from 'lucide-react';
import { stockService } from '@/services/stock.service';

interface StockMovement {
  id: string;
  sku: string;
  movementType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  timestamp: string;
  reference?: string;
}

export default function StockMovementsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const { filters, setFilter } = useFilters({
    initialFilters: { movementType: 'all' },
  });

  useEffect(() => {
    const fetchMovements = async () => {
      setIsLoading(true);
      try {
        const result = await stockService.getMovements({
          page: 1,
          limit: 100,
        });
        
        const formattedMovements: StockMovement[] = (result.movements || []).map((m: any) => ({
          id: m.id,
          sku: m.sku || m.variant?.sku || 'N/A',
          movementType: m.movementType || m.type || 'ADJUST',
          quantity: Math.abs(m.quantity || 0),
          previousQuantity: m.previousQuantity || 0,
          newQuantity: m.newQuantity || 0,
          reason: m.reason || 'Stock Movement',
          timestamp: m.timestamp || m.createdAt || new Date().toISOString(),
          reference: m.reference || m.orderNumber,
        }));
        
        setMovements(formattedMovements);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    fetchMovements();
  }, []);

  const filteredMovements = useMemo(() => {
    let result = movements;

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(m =>
        m.sku.toLowerCase().includes(search) ||
        m.reference?.toLowerCase().includes(search)
      );
    }

    if (filters.movementType && filters.movementType !== 'all') {
      result = result.filter(m => m.movementType === filters.movementType);
    }

    return result;
  }, [movements, searchTerm, filters.movementType]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } = usePagination({
    totalItems: filteredMovements.length,
    itemsPerPage: 20,
  });

  const paginatedMovements = filteredMovements.slice(startIndex, endIndex);

  const getMovementBadge = (type: string) => {
    const config: Record<string, { color: string; icon: React.ComponentType<{ className?: string }> }> = {
      IN: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: TrendingUp },
      OUT: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400', icon: TrendingDown },
      ADJUST: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Edit },
    };
    const { color, icon: Icon } = config[type] || { color: 'bg-gray-100 text-gray-800', icon: Edit };
    return (
      <Badge className={color}>
        <Icon className="w-3 h-3 mr-1" />
        {type}
      </Badge>
    );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Movements"
        description="Track all inventory movements and changes"
        actions={
          <Button onClick={() => router.push('/inventory/movements/export')}>
            Export CSV
          </Button>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-card border rounded-lg">
              <div className="text-sm text-muted-foreground">Total Movements</div>
              <div className="text-2xl font-bold mt-1">{movements.length}</div>
            </div>
            <div className="p-4 bg-card border rounded-lg">
              <div className="text-sm text-muted-foreground">Stock In</div>
              <div className="text-2xl font-bold mt-1 text-green-600">
                {movements.filter(m => m.movementType === 'IN').length}
              </div>
            </div>
            <div className="p-4 bg-card border rounded-lg">
              <div className="text-sm text-muted-foreground">Stock Out</div>
              <div className="text-2xl font-bold mt-1 text-red-600">
                {movements.filter(m => m.movementType === 'OUT').length}
              </div>
            </div>
            <div className="p-4 bg-card border rounded-lg">
              <div className="text-sm text-muted-foreground">Adjustments</div>
              <div className="text-2xl font-bold mt-1 text-yellow-600">
                {movements.filter(m => m.movementType === 'ADJUST').length}
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by SKU or reference..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <select
                  value={filters.movementType}
                  onChange={(e) => setFilter('movementType', e.target.value)}
                  className="border rounded-md px-3 py-2 text-sm bg-background"
                >
                  <option value="all">All Movements</option>
                  <option value="IN">Stock In</option>
                  <option value="OUT">Stock Out</option>
                  <option value="ADJUST">Adjustments</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Previous</TableHead>
                  <TableHead>New</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedMovements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10}>
                      <EmptyState
                        icon="search"
                        title="No movements found"
                        description="Try adjusting your search or filters"
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedMovements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell className="font-mono text-sm">{movement.id}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">{movement.sku}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getMovementBadge(movement.movementType)}</TableCell>
                      <TableCell className="font-semibold">
                        {movement.movementType === 'OUT' ? '-' : movement.movementType === 'IN' ? '+' : ''}{movement.quantity}
                      </TableCell>
                      <TableCell className="text-sm">{movement.previousQuantity}</TableCell>
                      <TableCell className="font-semibold">{movement.newQuantity}</TableCell>
                      <TableCell className="text-sm">{movement.reason}</TableCell>
                      <TableCell className="text-sm">{formatDate(movement.timestamp)}</TableCell>
                      <TableCell className="font-mono text-sm">{movement.reference || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <DataTablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredMovements.length}
            startIndex={startIndex}
            endIndex={endIndex}
            itemsPerPage={itemsPerPage}
            onPageChange={goToPage}
            onItemsPerPageChange={setItemsPerPage}
            getPageNumbers={getPageNumbers}
          />
        </>
      )}
    </div>
  );
}