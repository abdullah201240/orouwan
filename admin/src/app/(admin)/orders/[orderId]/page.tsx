'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { getOrderById, updateOrderStatus, type OrderResponse } from '@/services/orders.service';
import { Invoice } from '@/components/orders/Invoice';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ArrowLeft, Copy, Check, MapPin, Package, Phone, Mail, Printer, Edit2 } from 'lucide-react';
import Image from 'next/image';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
};

const validTransitions: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

export default function OrderDetailsPage({ params }: { params: Promise<{ orderId: string }> }) {
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const resolvedParams = await params;
        const { data } = await getOrderById(resolvedParams.orderId);
        if (data) {
          setOrder(data);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [params]);

  const copyOrderId = () => {
    if (order) {
      navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStatusUpdate = async (statusToUpdate?: string) => {
    const status = statusToUpdate || newStatus;
    if (!order || !status) {
      return;
    }

    setUpdating(true);
    try {
      const reason = status === 'cancelled' ? cancelReason : undefined;
      const { data, error } = await updateOrderStatus(order.id, status, reason);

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
        setOrder(data);
        setShowCancelDialog(false);
        setCancelReason('');
        setNewStatus('');
        
        // Show success alert
        Swal.fire({
          title: 'Success!',
          html: `Order status updated to <strong>${status.charAt(0).toUpperCase() + status.slice(1)}</strong>`,
          icon: 'success',
          confirmButtonColor: '#000000',
          timer: 2000,
          timerProgressBar: true,
        });
      }
    } catch (err) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to update order status',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusChange = (status: string) => {
    setNewStatus(status);
    if (status === 'cancelled') {
      setShowCancelDialog(true);
    } else {
      // Show confirmation before updating
      Swal.fire({
        title: 'Update Order Status?',
        html: `Are you sure you want to change the status to <strong>${status.charAt(0).toUpperCase() + status.slice(1)}</strong>?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#000000',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Yes, Update',
        cancelButtonText: 'Cancel',
      }).then((result) => {
        if (result.isConfirmed) {
          handleStatusUpdate(status); // Pass status directly
        } else {
          setNewStatus('');
        }
      });
    }
  };

  const handlePrintInvoice = () => {
    setShowInvoice(true);
    setTimeout(() => {
      window.print();
      setShowInvoice(false);
    }, 100);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return `৳${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12 px-4">
        <h2 className="text-2xl font-bold mb-4">Order not found</h2>
        <Link href="/orders">
          <Button>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  // Show invoice for printing
  if (showInvoice) {
    return <Invoice order={order} />;
  }

  const allowedTransitions = validTransitions[order.status] || [];

  return (
    <div className="space-y-6 px-1 py-4 sm:px-4">
      {/* Dynamic Responsive Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Link href="/orders">
            <Button variant="ghost" size="sm" className="pl-0 sm:pl-2">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back
            </Button>
          </Link>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Order Details</h1>
              <Badge className={`${statusColors[order.status]} text-xs font-semibold px-2 py-0.5`}>
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm text-muted-foreground">{order.orderNumber}</span>
              <button onClick={copyOrderId} className="p-1 hover:bg-muted rounded transition-colors" aria-label="Copy Order Number">
                <Copy className="h-3 w-3" />
              </button>
              {copied && <Check className="h-3 w-3 text-green-600 animate-in fade-in duration-200" />}
            </div>
          </div>
        </div>

        {/* Header Action Buttons - Wrap Cleanly on Mobile */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
          {order.status !== 'cancelled' && (
            <Link href={`/orders/${order.id}/edit`} className="flex-1 sm:flex-initial">
              <Button variant="outline" size="sm" className="w-full">
                <Edit2 className="h-4 w-4 mr-2" />
                Edit Order
              </Button>
            </Link>
          )}
          <Button onClick={handlePrintInvoice} variant="outline" size="sm" className="flex-1 sm:flex-initial">
            <Printer className="h-4 w-4 mr-2" />
            Invoice
          </Button>
          {allowedTransitions.length > 0 && (
            <div className="w-full sm:w-auto min-w-[150px] flex-1 sm:flex-initial">
              <Select onValueChange={handleStatusChange} value={newStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Update Status" />
                </SelectTrigger>
                <SelectContent>
                  {allowedTransitions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden">
            <CardHeader className="py-4 px-4 sm:px-6 border-b">
              <CardTitle className="flex items-center gap-2 text-base font-bold uppercase tracking-wider">
                <Package className="h-5 w-5 text-muted-foreground" />
                Order Items ({order.items.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y">
              {order.items.map((item) => (
                <div key={item.id} className="flex flex-col sm:flex-row gap-4 p-4 sm:p-6 transition-colors hover:bg-zinc-50/50">
                  {item.imageUrl ? (
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg overflow-hidden border bg-gray-50 self-start sm:self-auto">
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="(max-width: 640px) 80px, 96px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg border bg-gray-50 flex items-center justify-center self-start sm:self-auto">
                      <Package className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base text-zinc-900 leading-snug line-clamp-2">
                      {item.productName}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Variant: {item.variantName || 'Default'}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-zinc-600">
                      <span>Size: <strong className="font-medium text-zinc-900">{item.size}</strong></span>
                      {item.color && (
                        <span>Color: <strong className="font-medium text-zinc-900">{item.color}</strong></span>
                      )}
                      <span>Qty: <strong className="font-medium text-zinc-900">{item.quantity}</strong></span>
                    </div>
                  </div>

                  {/* Responsive Price/Total Columns */}
                  <div className="flex sm:flex-col justify-between sm:justify-start items-center sm:items-end gap-1.5 border-t sm:border-t-0 pt-3 sm:pt-0 mt-2 sm:mt-0">
                    <div className="text-left sm:text-right">
                      <p className="font-semibold text-zinc-900">{formatCurrency(Number(item.price))}</p>
                      <p className="text-[10px] text-muted-foreground sm:mt-0.5">each</p>
                    </div>
                    <div className="text-right border-l pl-4 sm:border-l-0 sm:pl-0 sm:mt-auto">
                      <p className="text-xs text-muted-foreground sm:hidden">Total</p>
                      <p className="font-bold text-sm sm:text-base text-zinc-950">
                        {formatCurrency(Number(item.totalPrice))}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-4 px-4 sm:px-6 border-b">
              <CardTitle className="flex items-center gap-2 text-base font-bold uppercase tracking-wider">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <div className="space-y-1.5 text-sm text-zinc-700">
                <p className="font-semibold text-zinc-900 text-base">{order.customerName}</p>
                <p className="leading-relaxed">{order.shippingAddress.address}</p>
                {order.shippingAddress.apartment && (
                  <p className="bg-zinc-50 border px-2 py-1 rounded inline-block text-xs mt-1">
                    Apartment/Unit: {order.shippingAddress.apartment}
                  </p>
                )}
                {order.shippingAddress.shippingZone && (
                  <p className="capitalize text-muted-foreground text-xs pt-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                    Zone: {order.shippingAddress.shippingZone}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Side Cards */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold uppercase tracking-wider">Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm truncate text-zinc-700">{order.customerEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-sm text-zinc-700">{order.customerPhone}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold uppercase tracking-wider">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium text-zinc-950">{formatCurrency(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="font-medium text-zinc-950">
                  {Number(order.shippingCost) === 0
                    ? 'FREE'
                    : formatCurrency(Number(order.shippingCost))}
                </span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="font-semibold text-green-600">
                    -{formatCurrency(Number(order.discount))}
                  </span>
                </div>
              )}
              <div className="border-t pt-3.5 space-y-2.5">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-zinc-900">Total</span>
                  <span className="text-xl font-black text-zinc-950">{formatCurrency(Number(order.total))}</span>
                </div>
                <div className="flex justify-between text-sm text-green-600 font-medium">
                  <span>Received Amount</span>
                  <span>{formatCurrency(Number(order.receivedAmount || 0))}</span>
                </div>
                <div className="flex justify-between text-sm text-destructive font-semibold border-t border-dashed pt-2">
                  <span>Remaining Due</span>
                  <span>{formatCurrency(Math.max(0, Number(order.total) - Number(order.receivedAmount || 0)))}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold uppercase tracking-wider">Order Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-zinc-700">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Payment Method</span>
                <span className="font-medium text-right">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Payment Status</span>
                <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5 capitalize">{order.paymentStatus}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Order Date</span>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Updated</span>
                <span>{formatDate(order.updatedAt)}</span>
              </div>
              {order.trackingNumber && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tracking Number</span>
                  <span className="font-medium text-zinc-950">{order.trackingNumber}</span>
                </div>
              )}
              {order.notes && (
                <div className="pt-2.5 border-t border-dashed">
                  <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider mb-1">Notes</p>
                  <p className="text-sm bg-zinc-50 p-2 border rounded italic text-zinc-600 leading-relaxed">{order.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="max-w-[95%] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancelling this order. This action will restock the items.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter cancellation reason..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="min-h-[100px] mt-2"
          />
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCancelDialog(false);
                setNewStatus('');
              }}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleStatusUpdate('cancelled')}
              disabled={updating || !cancelReason.trim()}
              className="w-full sm:w-auto"
            >
              {updating ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
