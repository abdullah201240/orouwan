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
import { Search, IndianRupee, Landmark, Wallet, CheckCircle, Receipt, ArrowUpDown } from 'lucide-react';

const paymentStatusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  paid: 'bg-green-100 text-green-800 border-green-200',
  partially_paid: 'bg-blue-100 text-blue-800 border-blue-200',
  partially: 'bg-blue-100 text-blue-800 border-blue-200',
  refunded: 'bg-gray-100 text-gray-800 border-gray-200',
};

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
};

export default function AccountsPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');

  // Overall financial sums from the backend
  const [totalReceivables, setTotalReceivables] = useState(0);
  const [totalReceived, setTotalReceived] = useState(0);

  // Edit payment modal states
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [receivedAmount, setReceivedAmount] = useState(0);
  const [saving, setSaving] = useState(false);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const [limit, setLimit] = useState(50); // Larger default limit for accounts view

  // Search input debouncer
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 400);
    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  // Reset page and cursors whenever any filter, search, or limit changes
  useEffect(() => {
    setPage(1);
    setCursor(undefined);
    setNextCursor(null);
    setCursorStack([]);
  }, [debouncedSearchTerm, paymentStatusFilter, paymentMethodFilter, limit]);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const search = debouncedSearchTerm || undefined;
      // Get orders from server with server-side filters applied
      const { data } = await getOrders(
        page,
        limit,
        undefined,
        search,
        paymentStatusFilter,
        paymentMethodFilter,
        'cancelled',
        cursor
      );
      
      if (data) {
        setOrders(data.orders);
        setTotal(data.total);
        setTotalReceivables(data.totalReceivables || 0);
        setTotalReceived(data.totalReceived || 0);
        setNextCursor(data.nextCursor || null);
      }
    } catch (err) {
      console.error('Failed to load accounts orders:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearchTerm, paymentStatusFilter, paymentMethodFilter, cursor]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Financial aggregates
  const financials = useMemo(() => {
    return {
      receivables: totalReceivables,
      received: totalReceived,
      dues: Math.max(0, totalReceivables - totalReceived),
    };
  }, [totalReceivables, totalReceived]);

  const handleOpenPaymentModal = (order: OrderResponse) => {
    setSelectedOrder(order);
    setPaymentMethod(order.paymentMethod);
    setPaymentStatus(order.paymentStatus);
    setReceivedAmount(Number(order.receivedAmount || 0));
    setIsPaymentModalOpen(true);
  };

  const handlePaymentStatusChange = (status: string) => {
    setPaymentStatus(status);
    if (!selectedOrder) return;
    if (status === 'paid') {
      setReceivedAmount(Number(selectedOrder.total));
    } else if (status === 'pending') {
      setReceivedAmount(0);
    }
  };

  const handleSavePayment = async () => {
    if (!selectedOrder) return;

    setSaving(true);
    try {
      const { data, error } = await editOrder(selectedOrder.id, {
        paymentMethod,
        paymentStatus,
        receivedAmount: Number(receivedAmount),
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
        setIsPaymentModalOpen(false);
        Swal.fire({
          title: 'Updated!',
          text: `Payment details for ${selectedOrder.orderNumber} successfully saved.`,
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
        text: 'Failed to save payment changes.',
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-sans">Accounts & Collections</h1>
        <p className="text-muted-foreground mt-1">
          Monitor order receivables, verify Cash on Delivery (COD) amounts, and track outstanding customer dues.
        </p>
      </div>

      {/* Summary Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Receivables</CardTitle>
            <Receipt className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans">{formatCurrency(financials.receivables)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Value of all matching orders (inclusive of shipping/discounts)</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Received</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-green-600">{formatCurrency(financials.received)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Calculated cash collected and confirmed from invoices</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Outstanding Dues</CardTitle>
            <Landmark className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-destructive">{formatCurrency(financials.dues)}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Remaining payment balances due from customers</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Options */}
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
              <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
                <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                  <SelectValue placeholder="Payment Method" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="cod">Cash on Delivery (COD)</SelectItem>
                  <SelectItem value="online">Online Payment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="w-full md:w-48">
              <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                  <SelectValue placeholder="Payment Status" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="partially_paid">Partially Paid</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accounts List Table */}
      <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Wallet className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-semibold text-sm">No payment records found</p>
              <p className="text-xs text-muted-foreground/80 mt-1">Try adjusting your search query or filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-b border-border/30 hover:bg-muted/30">
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-6">Order Info</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Order Date</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Customer</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Order Status</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Payment Method</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Payment Status</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Order Total</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Received Amount</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right text-destructive">Remaining Due</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-center pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const due = Math.max(0, Number(order.total || 0) - Number(order.receivedAmount || 0));
                    return (
                      <TableRow key={order.id} className="hover:bg-muted/20 border-b border-border/20">
                        <TableCell className="pl-6 py-4 font-semibold text-sm">
                          <Link href={`/orders/${order.id}`} className="text-primary hover:underline font-mono">
                            {order.orderNumber}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                        <TableCell className="text-xs font-medium">
                          <p className="text-sm font-semibold">{order.customerName}</p>
                          <p className="text-[10px] text-muted-foreground font-sans mt-0.5">{order.customerPhone}</p>
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="outline" className={`capitalize font-semibold border ${statusColors[order.status] || 'bg-zinc-100 text-zinc-800 border-zinc-200'}`}>
                            {order.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs capitalize font-medium">
                          {order.paymentMethod === 'cod' ? (
                            <Badge variant="secondary" className="bg-zinc-100 text-zinc-800 border-zinc-200 select-none">Cash on Delivery</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-violet-100 text-violet-800 border-violet-200 select-none">Online Payment</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="outline" className={`capitalize font-semibold border ${paymentStatusColors[order.paymentStatus] || 'bg-zinc-100 text-zinc-800'}`}>
                            {order.paymentStatus.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold">{formatCurrency(Number(order.total))}</TableCell>
                        <TableCell className="text-right text-xs font-bold text-green-600">{formatCurrency(Number(order.receivedAmount || 0))}</TableCell>
                        <TableCell className={`text-right text-xs font-bold ${due > 0 ? 'text-destructive' : 'text-zinc-400'}`}>
                          {formatCurrency(due)}
                        </TableCell>
                        <TableCell className="text-center pr-6">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-lg text-xs font-semibold"
                            onClick={() => handleOpenPaymentModal(order)}
                          >
                            Collect / Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Clientside Pagination Controls with Page Size Option */}
          {total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-border/20">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-xs text-muted-foreground font-sans">
                  Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, total)} of {total} orders
                </span>
                
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-sans">Rows per page:</span>
                  <Select
                    value={limit.toString()}
                    onValueChange={(value) => {
                      setLimit(Number(value));
                    }}
                  >
                    <SelectTrigger className="h-8 w-18 text-xs bg-background/50 rounded-lg select-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl select-none">
                      {[10, 20, 50, 100].map((size) => (
                        <SelectItem key={size} value={size.toString()} className="text-xs">
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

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

      {/* Collect Payment / Edit Accounts Modal Dialog */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="sm:max-w-[480px] p-6 rounded-2xl border border-border/50 bg-card/95 backdrop-blur-lg shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border/40">
            <DialogTitle className="text-xl font-bold font-sans flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              Collect & Edit Payment Details
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Configure accounting information for order {selectedOrder?.orderNumber}.
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-4 text-sm">
              {/* Financial Status Summary */}
              <div className="p-3.5 rounded-xl bg-muted/20 border border-border/30 space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Order Total:</span>
                  <span className="font-bold">{formatCurrency(Number(selectedOrder.total))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Previously Received:</span>
                  <span className="font-bold text-green-600">{formatCurrency(Number(selectedOrder.receivedAmount || 0))}</span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-2 font-bold text-base">
                  <span className="text-xs text-muted-foreground self-center">Outstanding Dues:</span>
                  <span className="text-destructive">
                    {formatCurrency(Math.max(0, Number(selectedOrder.total) - Number(selectedOrder.receivedAmount || 0)))}
                  </span>
                </div>
              </div>

              {/* Form Input fields */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Payment Method</label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger className="w-full h-10 rounded-lg bg-background/50">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                      <SelectItem value="cod">Cash on Delivery (COD)</SelectItem>
                      <SelectItem value="online">Online Payment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Payment Status</label>
                  <Select value={paymentStatus} onValueChange={handlePaymentStatusChange}>
                    <SelectTrigger className="w-full h-10 rounded-lg bg-background/50">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="partially_paid">Partially Paid</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="refunded">Refunded</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-muted-foreground">Received Amount (BDT)</label>
                    <button
                      type="button"
                      className="text-[10px] text-primary hover:underline font-semibold"
                      onClick={() => {
                        setReceivedAmount(Number(selectedOrder.total));
                        setPaymentStatus('paid');
                      }}
                    >
                      Mark Fully Paid
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={receivedAmount}
                      onChange={(e) => {
                        const amt = Math.max(0, Number(e.target.value) || 0);
                        setReceivedAmount(amt);
                        // Auto update status if fully paid or partially paid
                        if (amt >= Number(selectedOrder.total)) {
                          setPaymentStatus('paid');
                        } else if (amt > 0 && amt < Number(selectedOrder.total)) {
                          setPaymentStatus('partially_paid');
                        } else if (amt === 0) {
                          setPaymentStatus('pending');
                        }
                      }}
                      className="pl-7 h-10 rounded-lg bg-background/50"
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
              onClick={() => setIsPaymentModalOpen(false)}
              className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSavePayment}
              disabled={saving}
              className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
            >
              {saving ? 'Saving...' : 'Save Collection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
