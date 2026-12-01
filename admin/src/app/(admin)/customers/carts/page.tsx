"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import {
  Search,
  Users,
  ShoppingBag,
  Eye,
  X,
  CheckCircle,
  Clock,
  Package,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  DollarSign,
  Filter,
  Loader2,
  Mail,
  Smartphone,
  ArrowUpDown,
  Laptop,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import KPICard from "@/components/ui/kpi-card";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { usePagination } from "@/hooks/usePagination";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/context/AuthContext";
import {
  customersService,
  type ActiveCart,
  type ActiveCartItem,
} from "@/services/customers.service";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

// ─── Avatar Component ─────────────────────────────────────────────────────────

function CustomerAvatar({
  name,
  image,
  size = "md",
}: {
  name: string;
  image?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeMap = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };
  const imgSizeMap = { sm: 32, md: 40, lg: 56, xl: 80 };

  const colors = [
    "bg-violet-500",
    "bg-blue-500",
    "bg-emerald-500",
    "bg-amber-500",
    "bg-rose-500",
    "bg-indigo-500",
    "bg-teal-500",
    "bg-orange-500",
  ];
  const colorIdx =
    name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % colors.length;
  const bgColor = colors[colorIdx];

  if (image) {
    return (
      <div
        className={`${sizeMap[size]} rounded-full overflow-hidden shrink-0 ring-2 ring-border`}
      >
        <Image
          src={image}
          alt={name}
          width={imgSizeMap[size]}
          height={imgSizeMap[size]}
          className="object-cover w-full h-full"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeMap[size]} ${bgColor} rounded-full flex items-center justify-center shrink-0 font-bold text-white ring-2 ring-white`}
    >
      {getInitials(name)}
    </div>
  );
}

// ─── Active Cart Drawer ────────────────────────────────────────────────────────

function CartDetailDrawer({
  cart,
  onClose,
}: {
  cart: ActiveCart | null;
  onClose: () => void;
}) {
  const isOpen = !!cart;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-card border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <ShoppingBag className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Cart Details</h2>
              <p className="text-xs text-muted-foreground">
                Items added by this customer
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {cart && (
          <div className="flex-1 overflow-y-auto flex flex-col justify-between">
            <div>
              {/* Profile Hero Section */}
              <div className="px-6 py-6 bg-gradient-to-br from-primary/5 via-transparent to-transparent border-b border-border">
                <div className="flex items-start gap-4">
                  <CustomerAvatar
                    name={cart.customer.name}
                    image={cart.customer.image}
                    size="xl"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="text-xl font-bold truncate">
                        {cart.customer.name}
                      </h3>
                      {cart.isGuest ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                          Guest Cart
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Registered User
                        </span>
                      )}
                    </div>
                    {cart.customer.email && (
                      <p className="text-sm text-muted-foreground mb-2 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {cart.customer.email}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Session ID: <code className="bg-muted px-1.5 py-0.5 rounded text-[10px]">{cart.sessionId}</code>
                    </p>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-3 mt-5">
                  <div className="bg-blue-50 rounded-xl p-3 text-center">
                    <ShoppingBag className="h-4 w-4 text-blue-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-blue-600">
                      {cart.itemsCount}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Total Items
                    </p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-3 text-center">
                    <DollarSign className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-emerald-600">
                      {formatCurrency(cart.totalPrice)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Cart Value
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-xl p-3 text-center">
                    <Clock className="h-4 w-4 text-purple-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-purple-600 truncate">
                      {formatDate(cart.updatedAt)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Last Active
                    </p>
                  </div>
                </div>
              </div>

              {/* Items Section */}
              <div className="px-6 py-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Items In Cart ({cart.items.length})
                </h4>
                <div className="space-y-3">
                  {cart.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/30 transition-colors"
                    >
                      {item.imageUrl ? (
                        <div className="w-12 h-14 rounded-lg overflow-hidden bg-muted shrink-0 relative border border-border">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={48}
                            height={56}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-14 rounded-lg bg-muted shrink-0 flex items-center justify-center border border-border">
                          <Package className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {item.color} · {item.size} · Qty: {item.quantity}
                        </p>
                        <p className="text-xs text-muted-foreground font-semibold mt-1">
                          {formatCurrency(item.price)} each
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-primary">
                          {formatCurrency(item.totalPrice)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline / Additional details */}
              <div className="px-6 py-4 border-t border-border bg-muted/10">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Cart Timeline
                </h4>
                <div className="relative pl-5 space-y-4 text-sm">
                  <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-border" />
                  <div className="flex items-start gap-3">
                    <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center shrink-0 -ml-2 mt-0.5 ring-2 ring-background">
                      <ShoppingBag className="h-2 w-2 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">First Item Added</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(cart.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 -ml-2 mt-0.5 ring-2 ring-background">
                      <Clock className="h-2 w-2 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">Last Activity</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(cart.updatedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            {cart.customer.email && (
              <div className="px-6 py-4 border-t border-border shrink-0 bg-card">
                <Button className="w-full gap-2">
                  <Mail className="h-4 w-4" />
                  Send Cart Recovery Email
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ActiveCartsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [carts, setCarts] = useState<ActiveCart[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedCart, setSelectedCart] = useState<ActiveCart | null>(null);

  const debouncedSearch = useDebounce(searchInput, 400);

  const loadCarts = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await customersService.getActiveCarts();
      if (result.data) {
        setCarts(result.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadCarts();
    }
  }, [isAuthenticated, loadCarts]);

  // Client side search and filtering
  const filteredCarts = useMemo(() => {
    return carts.filter((cart) => {
      // Filter by type
      if (filterType === "registered" && cart.isGuest) return false;
      if (filterType === "guest" && !cart.isGuest) return false;

      // Filter by search query
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase();
        const matchesName = cart.customer.name.toLowerCase().includes(query);
        const matchesEmail = cart.customer.email?.toLowerCase().includes(query) || false;
        const matchesProduct = cart.items.some((item) =>
          item.productName.toLowerCase().includes(query)
        );
        return matchesName || matchesEmail || matchesProduct;
      }

      return true;
    });
  }, [carts, filterType, debouncedSearch]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage } =
    usePagination({ totalItems: filteredCarts.length, itemsPerPage: 20 });

  const paginatedCarts = filteredCarts.slice(startIndex, endIndex);

  // Compute local metrics
  const metrics = useMemo(() => {
    const totalCount = filteredCarts.length;
    const totalItems = filteredCarts.reduce((sum, c) => sum + c.itemsCount, 0);
    const totalValue = filteredCarts.reduce((sum, c) => sum + c.totalPrice, 0);
    const guestCarts = filteredCarts.filter((c) => c.isGuest).length;
    const registeredCarts = totalCount - guestCarts;

    return {
      totalCount,
      totalItems,
      totalValue,
      guestCarts,
      registeredCarts,
    };
  }, [filteredCarts]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* KPI Stats */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Active Carts"
            value={metrics.totalCount}
            trend="up"
            icon={ShoppingBag}
            description="Carts with items"
          />
          <KPICard
            title="Items in Carts"
            value={metrics.totalItems}
            trend="up"
            icon={Package}
            description="Total quantity"
          />
          <KPICard
            title="Estimated Cart Value"
            value={formatCurrency(metrics.totalValue)}
            trend="up"
            icon={DollarSign}
            description="Potential revenue"
          />
          <KPICard
            title="Users vs Guests"
            value={`${metrics.registeredCarts} / ${metrics.guestCarts}`}
            trend="up"
            icon={Users}
            description="Registered vs. Guest"
          />
        </div>

        {/* Page Header */}
        <PageHeader
          title="Active Carts"
          description="View what items customers are adding to their shopping carts in real time"
          actions={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={loadCarts}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          }
        />

        {/* Search & Filters */}
        <div className="rounded-xl bg-card border border-border/50 p-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by customer, email, or item..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-44 h-9">
                  <SelectValue placeholder="Cart Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Carts</SelectItem>
                  <SelectItem value="registered">Registered Users</SelectItem>
                  <SelectItem value="guest">Guests</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="text-sm text-muted-foreground ml-auto shrink-0">
              {isLoading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading...
                </span>
              ) : (
                `${filteredCarts.length.toLocaleString()} cart${filteredCarts.length !== 1 ? "s" : ""}`
              )}
            </div>
          </div>
        </div>

        {/* Carts Table */}
        <div className="rounded-xl bg-card border border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Items Count
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Cart Value
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Last Active
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                          <div className="space-y-1.5">
                            <div className="h-3 w-32 bg-muted rounded animate-pulse" />
                            <div className="h-2.5 w-24 bg-muted rounded animate-pulse" />
                          </div>
                        </div>
                      </td>
                      {[...Array(4)].map((_, j) => (
                        <td key={j} className="py-3 px-4">
                          <div className="h-3 w-20 bg-muted rounded animate-pulse" />
                        </td>
                      ))}
                      <td className="py-3 px-4">
                        <div className="h-3 w-16 bg-muted rounded animate-pulse ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : paginatedCarts.length > 0 ? (
                  paginatedCarts.map((cart) => (
                    <tr
                      key={cart.sessionId}
                      className="border-t border-border hover:bg-muted/30 transition-colors cursor-pointer animate-in fade-in-50 duration-200"
                      onClick={() => setSelectedCart(cart)}
                    >
                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <CustomerAvatar
                            name={cart.customer.name}
                            image={cart.customer.image}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate max-w-44">
                              {cart.customer.name}
                            </p>
                            {cart.customer.email && (
                              <p className="text-xs text-muted-foreground truncate max-w-44">
                                {cart.customer.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status badge */}
                      <td className="py-3 px-4">
                        {cart.isGuest ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Guest
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Registered
                          </span>
                        )}
                      </td>

                      {/* Items Count */}
                      <td className="py-3 px-4 text-sm font-medium">
                        {cart.itemsCount} item{cart.itemsCount !== 1 ? "s" : ""}
                      </td>

                      {/* Cart Value */}
                      <td className="py-3 px-4 text-sm font-bold text-primary">
                        {formatCurrency(cart.totalPrice)}
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 opacity-50" />
                          {formatDateTime(cart.updatedAt)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCart(cart);
                          }}
                        >
                          <Eye className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12">
                      <EmptyState
                        title="No active carts found"
                        description="Try modifying your search or filters, or check back later."
                        icon="search"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredCarts.length > itemsPerPage && (
            <div className="border-t border-border px-4 py-3 flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Showing {startIndex + 1} to{" "}
                {Math.min(endIndex, filteredCarts.length)} of{" "}
                {filteredCarts.length} carts
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cart Details Slide-out Drawer */}
      <CartDetailDrawer
        cart={selectedCart}
        onClose={() => setSelectedCart(null)}
      />
    </>
  );
}
