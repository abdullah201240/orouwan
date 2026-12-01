'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { getOrders, editOrder, type OrderResponse } from '@/services/orders.service';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Search, Wallet, TrendingUp, TrendingDown, DollarSign, Tag, Truck, Percent, PlusCircle } from 'lucide-react';

export default function OrderCostingPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  // Overall costing aggregates for dashboard
  const [totalCostingStats, setTotalCostingStats] = useState({
    totalReceived: 0,
    totalProductCost: 0,
    totalMarketingCost: 0,
    totalShippingCost: 0,
    totalOtherCosts: 0,
    totalProfit: 0,
  });

  // Edit costing modal states
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Costing inputs
  const [productCost, setProductCost] = useState(0);
  const [marketingCost, setMarketingCost] = useState(0);
  const [actualShippingCost, setActualShippingCost] = useState(0);
  const [otherCosts, setOtherCosts] = useState(0);
  const [saving, setSaving] = useState(false);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const [limit, setLimit] = useState(50);

  // Search input debouncer
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 400);
    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  // Reset page and cursors whenever search or filters change
  useEffect(() => {
    setPage(1);
    setCursor(undefined);
    setNextCursor(null);
    setCursorStack([]);
  }, [debouncedSearchTerm, paymentStatusFilter, limit]);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const search = debouncedSearchTerm || undefined;
      const { data } = await getOrders(
        page,
        limit,
        undefined,
        search,
        paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined,
        undefined,
        'cancelled',
        cursor
      );

      if (data) {
        setOrders(data.orders);
        setTotal(data.total);
        setNextCursor(data.nextCursor || null);

        // Dynamically compute summaries for matching page orders
        const stats = data.orders.reduce(
          (acc, order) => {
            const rx = Number(order.receivedAmount || 0);
            const pc = Number(order.productCost || 0);
            const mc = Number(order.marketingCost || 0);
            const sc = Number(order.actualShippingCost || 0);
            const oc = Number(order.otherCosts || 0);
            const prof = Number(order.actualProfit || (rx - (pc + mc + sc + oc)));

            acc.totalReceived += rx;
            acc.totalProductCost += pc;
            acc.totalMarketingCost += mc;
            acc.totalShippingCost += sc;
            acc.totalOtherCosts += oc;
            acc.totalProfit += prof;
            return acc;
          },
          {
            totalReceived: 0,
            totalProductCost: 0,
            totalMarketingCost: 0,
            totalShippingCost: 0,
            totalOtherCosts: 0,
            totalProfit: 0,
          }
        );
        setTotalCostingStats(stats);
      }
    } catch (err) {
      console.error('Failed to load costing orders:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearchTerm, paymentStatusFilter, cursor]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleOpenCostingModal = (order: OrderResponse) => {
    setSelectedOrder(order);
    setProductCost(Number(order.productCost || 0));
    setMarketingCost(Number(order.marketingCost || 0));
    setActualShippingCost(Number(order.actualShippingCost || 0));
    setOtherCosts(Number(order.otherCosts || 0));
    setIsModalOpen(true);
  };

  const handleSaveCosting = async () => {
    if (!selectedOrder) return;

    setSaving(true);
    try {
      const { data, error } = await editOrder(selectedOrder.id, {
        productCost: Number(productCost),
        marketingCost: Number(marketingCost),
        actualShippingCost: Number(actualShippingCost),
        otherCosts: Number(otherCosts),
      });

      if (error) {
        Swal.fire({
          title: 'Error!',
          text: error.message,
          icon: 'error',
          confirmButtonColor: '#000000',
        });
        return;
      }

      if (data) {
        setIsModalOpen(false);
        Swal.fire({
          title: 'Saved!',
          text: `Costing for ${selectedOrder.orderNumber} successfully updated.`,
          icon: 'success',
          confirmButtonColor: '#000000',
          timer: 1500,
          timerProgressBar: true,
        });
        fetchOrders();
      }
    } catch (err) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to update costing details.',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `৳${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const liveProfit = useMemo(() => {
    if (!selectedOrder) return 0;
    const received = Number(selectedOrder.receivedAmount || 0);
    return received - (productCost + marketingCost + actualShippingCost + otherCosts);
  }, [selectedOrder, productCost, marketingCost, actualShippingCost, otherCosts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-sans">Order Costing & Real Profit</h1>
        <p className="text-muted-foreground mt-1">
          Add product production price (COGS), marketing spends, delivery costs, and view actual net profit margins per order.
        </p>
      </div>

      {/* Top costing aggregates panels */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Collected Amount</CardTitle>
            <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-emerald-600 dark:text-emerald-400">{formatCurrency(totalCostingStats.totalReceived)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Total revenue collected from these orders</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Product Cost</CardTitle>
            <Tag className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-amber-600 dark:text-amber-400">{formatCurrency(totalCostingStats.totalProductCost)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Cost of Goods Sold (COGS) / production cost</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Marketing Ad Cost</CardTitle>
            <Percent className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-blue-600 dark:text-blue-400">{formatCurrency(totalCostingStats.totalMarketingCost)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Acquisition cost paid for ads & conversion</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Real Net Profit</CardTitle>
            {totalCostingStats.totalProfit >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-sans ${totalCostingStats.totalProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>
              {formatCurrency(totalCostingStats.totalProfit)}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Actual collected revenue minus all costing overheads</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order number or customer name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-10 rounded-lg bg-background/50"
              />
            </div>

            <div className="w-full md:w-48">
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                  <SelectValue placeholder="Payment Status" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                  <SelectItem value="all">All Payment Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="partially_paid">Partially Paid</SelectItem>
                  <SelectItem value="paid">Paid Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Costing Table */}
      <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <PlusCircle className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-semibold text-sm">No orders matching search criteria</p>
              <p className="text-xs text-muted-foreground/80 mt-1">Ensure the order amounts are collected to evaluate profits.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-b border-border/30 hover:bg-muted/30">
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-6">Order Info</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Collected Amt</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Product Cost</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Marketing Cost</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Actual Delivery</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Other Costs</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Total Cost</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right font-bold">Net Profit</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-center pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const rx = Number(order.receivedAmount || 0);
                    const pc = Number(order.productCost || 0);
                    const mc = Number(order.marketingCost || 0);
                    const sc = Number(order.actualShippingCost || 0);
                    const oc = Number(order.otherCosts || 0);
                    const totalCost = pc + mc + sc + oc;
                    const profit = rx - totalCost;

                    return (
                      <TableRow key={order.id} className="hover:bg-muted/20 border-b border-border/20">
                        <TableCell className="pl-6 py-4 font-semibold text-sm">
                          <Link href={`/orders/${order.id}`} className="text-primary hover:underline font-mono">
                            {order.orderNumber}
                          </Link>
                          <p className="text-[10px] text-muted-foreground font-sans mt-0.5">{order.customerName}</p>
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(rx)}</TableCell>
                        <TableCell className="text-right text-xs text-amber-600 dark:text-amber-400 font-medium">{formatCurrency(pc)}</TableCell>
                        <TableCell className="text-right text-xs text-blue-600 dark:text-blue-400 font-medium">{formatCurrency(mc)}</TableCell>
                        <TableCell className="text-right text-xs text-zinc-600 dark:text-zinc-300 font-medium">{formatCurrency(sc)}</TableCell>
                        <TableCell className="text-right text-xs text-zinc-500 dark:text-zinc-400 font-medium">{formatCurrency(oc)}</TableCell>
                        <TableCell className="text-right text-xs font-semibold text-foreground">{formatCurrency(totalCost)}</TableCell>
                        <TableCell className={`text-right text-xs font-bold ${profit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {formatCurrency(profit)}
                        </TableCell>
                        <TableCell className="text-center pr-6">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-lg text-xs font-semibold"
                            onClick={() => handleOpenCostingModal(order)}
                          >
                            Edit Costing
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination Controls */}
          {total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-border/20">
              <span className="text-xs text-muted-foreground font-sans">
                Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} orders
              </span>

              {(total > limit || cursorStack.length > 0) && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={cursorStack.length === 0}
                    onClick={() => {
                      const prevCursors = [...cursorStack];
                      const prevCursorValue = prevCursors.pop();
                      setCursorStack(prevCursors);
                      setCursor(prevCursorValue ? prevCursorValue : undefined);
                      setPage((p) => Math.max(1, p - 1));
                    }}
                    className="h-8 rounded-lg text-xs font-semibold"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!nextCursor}
                    onClick={() => {
                      if (nextCursor) {
                        setCursorStack((prev) => [...prev, cursor || '']);
                        setCursor(nextCursor);
                        setPage((p) => p + 1);
                      }
                    }}
                    className="h-8 rounded-lg text-xs font-semibold"
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Costing Modal Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[480px] p-6 rounded-2xl border border-border/50 bg-card/95 backdrop-blur-lg shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border/40">
            <DialogTitle className="text-xl font-bold font-sans flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              Configure Order Costing
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Add all costing metrics below to find actual profit for {selectedOrder?.orderNumber}.
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-4 text-sm">
              {/* Collected and Profit Margin Summary */}
              <div className="p-3.5 rounded-xl bg-muted/20 border border-border/30 space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground font-sans">Collected Revenue:</span>
                  <span className="font-semibold text-emerald-600">{formatCurrency(Number(selectedOrder.receivedAmount || 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground font-sans">Total Costs:</span>
                  <span className="font-semibold">{formatCurrency(productCost + marketingCost + actualShippingCost + otherCosts)}</span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-2 font-bold text-base">
                  <span className="text-xs text-muted-foreground self-center">Computed Net Profit:</span>
                  <span className={liveProfit >= 0 ? 'text-green-600' : 'text-destructive'}>
                    {formatCurrency(liveProfit)}
                  </span>
                </div>
              </div>

              {/* Form costing inputs */}
              <div className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Product Price / Production Cost (COGS)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={productCost}
                      onChange={(e) => setProductCost(Math.max(0, Number(e.target.value) || 0))}
                      className="pl-7 h-10 rounded-lg bg-background/50 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Marketing Cost (CAC / Ads)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={marketingCost}
                      onChange={(e) => setMarketingCost(Math.max(0, Number(e.target.value) || 0))}
                      className="pl-7 h-10 rounded-lg bg-background/50 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Actual Delivery / Shipping Cost</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={actualShippingCost}
                      onChange={(e) => setActualShippingCost(Math.max(0, Number(e.target.value) || 0))}
                      className="pl-7 h-10 rounded-lg bg-background/50 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Other Custom Costs (Packaging, overheads)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={otherCosts}
                      onChange={(e) => setOtherCosts(Math.max(0, Number(e.target.value) || 0))}
                      className="pl-7 h-10 rounded-lg bg-background/50 font-sans"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2 border-t border-border/40 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveCosting}
              disabled={saving}
              className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
            >
              {saving ? 'Saving...' : 'Save Costing'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
