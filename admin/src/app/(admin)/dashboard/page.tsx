"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import KPICard from '@/components/ui/kpi-card';
import { 
  Package, 
  TrendingUp, 
  Loader2, 
  ShoppingCart, 
  DollarSign, 
  Clock, 
  AlertTriangle,
  ArrowRight,
  Eye,
  ShoppingBag
} from 'lucide-react';
import { productsService } from '@/services/products.service';
import { stockService } from '@/services/stock.service';
import { getOrderStats, getOrders, type OrderResponse } from '@/services/orders.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ProductStats {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  totalVariants: number;
}

interface StockStats {
  totalItems: number;
  inStockItems: number;
  lowStockItems: number;
  outOfStockItems: number;
  totalStock: number;
  totalValue: number;
}

interface ClientOrderStats {
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  todayOrders: number;
  todayRevenue: number;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  processing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  refunded: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
};

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [productStats, setProductStats] = useState<ProductStats | null>(null);
  const [stockStats, setStockStats] = useState<StockStats | null>(null);
  const [orderStats, setOrderStats] = useState<ClientOrderStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderResponse[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const [productsRes, stockRes, orderStatsRes, recentOrdersRes] = await Promise.all([
          productsService.getStats(),
          stockService.getStats(),
          getOrderStats(),
          getOrders(1, 5),
        ]);
        
        setProductStats(productsRes as unknown as ProductStats);
        setStockStats(stockRes as unknown as StockStats);
        
        if (orderStatsRes?.data) {
          setOrderStats(orderStatsRes.data as unknown as ClientOrderStats);
        }
        if (recentOrdersRes?.data) {
          setRecentOrders(recentOrdersRes.data.orders);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard stats', error);
        setProductStats(null);
        setStockStats(null);
        setOrderStats(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const formatPrice = (price: number) => `৳ ${price.toLocaleString('en-BD')}`;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Active orders require immediate attention
  const activeOrdersCount = (orderStats?.pendingOrders || 0) + (orderStats?.processingOrders || 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Real-time overview of your store&apos;s performance, stock levels, and order activities.
        </p>
      </div>

      {/* Stats Section 1: Financials & Orders */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Sales & Orders</h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Total Revenue"
            value={formatPrice(orderStats?.totalRevenue || 0)}
            trend="up"
            icon={DollarSign}
            description="Overall earnings"
          />
          <KPICard
            title="Today's Revenue"
            value={formatPrice(orderStats?.todayRevenue || 0)}
            change={orderStats?.todayRevenue ? `+${formatPrice(orderStats.todayRevenue)}` : undefined}
            trend={orderStats?.todayRevenue ? "up" : "neutral"}
            icon={TrendingUp}
            description="Earned today"
          />
          <KPICard
            title="Total Orders"
            value={orderStats?.totalOrders || 0}
            change={orderStats?.todayOrders ? `+${orderStats.todayOrders} today` : undefined}
            trend={orderStats?.todayOrders ? "up" : "neutral"}
            icon={ShoppingCart}
            description="Customer orders placed"
          />
          <KPICard
            title="Fulfillment Backlog"
            value={activeOrdersCount}
            trend={activeOrdersCount > 5 ? "down" : "neutral"}
            icon={Clock}
            description="Pending & processing orders"
            className={activeOrdersCount > 0 ? "border-l-4 border-yellow-500" : undefined}
          />
        </div>
      </div>

      {/* Stats Section 2: Products & Inventory */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Products & Stock Status</h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Total Products"
            value={productStats?.totalProducts || 0}
            change={productStats?.activeProducts ? `${productStats.activeProducts} active` : undefined}
            trend="neutral"
            icon={ShoppingBag}
            description="Catalog size"
          />
          <KPICard
            title="Total Stock Items"
            value={stockStats?.totalStock || 0}
            trend="neutral"
            icon={Package}
            description="Total units in inventory"
          />
          <KPICard
            title="Low Stock Warning"
            value={stockStats?.lowStockItems || 0}
            trend={stockStats?.lowStockItems ? "down" : "neutral"}
            icon={AlertTriangle}
            description="Items needing restock"
            className={stockStats?.lowStockItems ? "border-l-4 border-amber-500 bg-amber-500/5" : undefined}
          />
          <KPICard
            title="Out of Stock"
            value={stockStats?.outOfStockItems || 0}
            trend={stockStats?.outOfStockItems ? "down" : "neutral"}
            icon={AlertTriangle}
            description="Currently unavailable"
            className={stockStats?.outOfStockItems ? "border-l-4 border-red-500 bg-red-500/5" : undefined}
          />
        </div>
      </div>

      {/* Grid: Value, Status Breakdowns, Recent Orders */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {/* Inventory Value Card */}
        <div className="rounded-lg border bg-card text-card-foreground p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Package className="h-5 w-5 text-muted-foreground" />
            Inventory Valuation
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/40">
              <span className="text-sm text-muted-foreground">Total Stock Value</span>
              <span className="text-xl font-bold text-primary">{formatPrice(stockStats?.totalValue || 0)}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/40">
              <span className="text-sm text-muted-foreground">Unique SKUs</span>
              <span className="text-xl font-bold">{stockStats?.totalItems || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/40">
              <span className="text-sm text-muted-foreground">Catalog Variants</span>
              <span className="text-xl font-bold">{productStats?.totalVariants || 0}</span>
            </div>
          </div>
        </div>

        {/* Order Status Breakdown */}
        <div className="rounded-lg border bg-card text-card-foreground p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-muted-foreground" />
            Order Breakdown
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-yellow-500" />
                <span className="text-sm font-medium">Pending Approval</span>
              </div>
              <span className="font-semibold text-sm">{orderStats?.pendingOrders || 0}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-purple-500" />
                <span className="text-sm font-medium">Processing / Packaging</span>
              </div>
              <span className="font-semibold text-sm">{orderStats?.processingOrders || 0}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Delivered successfully</span>
              </div>
              <span className="font-semibold text-sm">{orderStats?.deliveredOrders || 0}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span className="text-sm font-medium">Cancelled</span>
              </div>
              <span className="font-semibold text-sm">{orderStats?.cancelledOrders || 0}</span>
            </div>
          </div>
        </div>

        {/* Stock Status Overview */}
        <div className="rounded-lg border bg-card text-card-foreground p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            Stock Availability
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Fully In Stock</span>
              </div>
              <span className="font-semibold text-sm">{stockStats?.inStockItems || 0}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="text-sm font-medium">Low Stock Items</span>
              </div>
              <span className="font-semibold text-sm text-amber-600 dark:text-amber-400">{stockStats?.lowStockItems || 0}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span className="text-sm font-medium">Out of Stock Items</span>
              </div>
              <span className="font-semibold text-sm text-red-600 dark:text-red-400">{stockStats?.outOfStockItems || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section: Recent Orders Table */}
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex items-center justify-between p-6 pb-4 border-b">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Recent Orders</h3>
            <p className="text-sm text-muted-foreground">The latest transactions and customer orders.</p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/orders" className="flex items-center gap-1.5">
              View All Orders
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="p-0 overflow-x-auto">
          {recentOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <ShoppingCart className="h-10 w-10 stroke-[1.5] mb-2" />
              <p className="text-sm">No recent orders found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-30 pl-6">Order Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-20 pr-6 text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium pl-6">
                      <Link href={`/orders/${order.id}`} className="hover:underline text-blue-600 dark:text-blue-400">
                        {order.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{order.customerName}</div>
                      <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[order.status] || 'bg-gray-100 text-gray-800'}>
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold uppercase">{order.paymentMethod}</span>
                        <span className="text-[10px] text-muted-foreground uppercase">{order.paymentStatus}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-sm">
                      {formatPrice(order.total)}
                    </TableCell>
                    <TableCell className="pr-6 text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link href={`/orders/${order.id}`}>
                          <Eye className="h-4 w-4" />
                          <span className="sr-only">View</span>
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}