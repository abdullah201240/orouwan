'use client';

import { useState, useMemo, useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTablePagination } from '@/components/common/DataTable/DataTablePagination';
import { usePagination } from '@/hooks/usePagination';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Download, Loader2 } from 'lucide-react';
import { getOrders, getOrderStats, OrderResponse, OrderStats } from '@/services/orders.service';
import { downloadCSV } from '@/lib/sku-export';

export default function SalesReportsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [stats, setStats] = useState<OrderStats | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [ordersRes, statsRes] = await Promise.all([
          getOrders(1, 200),
          getOrderStats(),
        ]);
        setOrders(ordersRes.data?.orders || []);
        setStats(statsRes.data || null);
      } catch {
        setOrders([]);
        setStats(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    if (!searchTerm) return orders;
    const search = searchTerm.toLowerCase();
    return orders.filter(
      (order) =>
        order.orderNumber?.toLowerCase().includes(search) ||
        order.customerName?.toLowerCase().includes(search) ||
        order.customerPhone?.toLowerCase().includes(search) ||
        order.status?.toLowerCase().includes(search)
    );
  }, [orders, searchTerm]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } =
    usePagination({ totalItems: filteredData.length, itemsPerPage: 10 });

  const paginatedData = filteredData.slice(startIndex, endIndex);

  const formatPrice = (price: number) => `৳ ${Math.round(price).toLocaleString('en-BD')}`;
  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = stats?.totalRevenue ?? nonCancelled.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const totalOrders = stats?.totalOrders ?? orders.length;
  const avgOrderValue = nonCancelled.length > 0 ? totalRevenue / nonCancelled.length : 0;

  const handleExport = () => {
    const headers = ['Order Number', 'Customer', 'Phone', 'Status', 'Payment', 'Total', 'Date'];
    const rows = filteredData.map((o) => [
      o.orderNumber,
      o.customerName,
      o.customerPhone,
      o.status,
      o.paymentMethod,
      String(o.total),
      o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadCSV(csv, `sales-report-${new Date().toISOString().split('T')[0]}.csv`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Reports"
        description="Track revenue, orders, and average order value"
        actions={
          <Button onClick={handleExport} disabled={filteredData.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Total Orders</div>
          <div className="text-2xl font-bold mt-1">{totalOrders}</div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Total Revenue</div>
          <div className="text-2xl font-bold mt-1">{formatPrice(totalRevenue)}</div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Delivered Orders</div>
          <div className="text-2xl font-bold mt-1">{stats?.statusBreakdown?.delivered ?? orders.filter((o) => o.status === 'delivered').length}</div>
        </div>
        <div className="p-4 bg-card border rounded-lg">
          <div className="text-sm text-muted-foreground">Avg Order Value</div>
          <div className="text-2xl font-bold mt-1">{formatPrice(avgOrderValue)}</div>
        </div>
      </div>

      <div className="bg-card border rounded-lg p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by order #, customer, phone, or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="bg-card border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No sales data found
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-sm font-medium">{order.orderNumber}</TableCell>
                  <TableCell>
                    <div>{order.customerName}</div>
                    <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{order.status}</Badge>
                  </TableCell>
                  <TableCell className="uppercase text-xs">{order.paymentMethod}</TableCell>
                  <TableCell className="font-semibold">{formatPrice(Number(order.total || 0))}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredData.length}
        startIndex={startIndex}
        endIndex={endIndex}
        itemsPerPage={itemsPerPage}
        onPageChange={goToPage}
        onItemsPerPageChange={setItemsPerPage}
        getPageNumbers={getPageNumbers}
      />
    </div>
  );
}
