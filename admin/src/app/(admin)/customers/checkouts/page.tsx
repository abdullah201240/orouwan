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
  ArrowUpDown,
  TrendingUp,
  MapPin,
  Phone,
  Tag,
  CreditCard,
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
  type CheckoutSession,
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
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeMap = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };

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

  return (
    <div
      className={`${sizeMap[size]} ${bgColor} rounded-full flex items-center justify-center shrink-0 font-bold text-white ring-2 ring-white`}
    >
      {getInitials(name)}
    </div>
  );
}

// ─── Active Checkout Drawer ──────────────────────────────────────────────────

function CheckoutDetailDrawer({
  session,
  onClose,
}: {
  session: CheckoutSession | null;
  onClose: () => void;
}) {
  const isOpen = !!session;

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
              <h2 className="text-base font-semibold">Checkout Session Details</h2>
              <p className="text-xs text-muted-foreground">
                Customer information and order progress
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

        {session && (
          <div className="flex-1 overflow-y-auto flex flex-col justify-between">
            <div>
              {/* Hero Profile */}
              <div className="px-6 py-6 bg-gradient-to-br from-primary/5 via-transparent to-transparent border-b border-border">
                <div className="flex items-start gap-4">
                  <CustomerAvatar
                    name={session.customer.name || "Guest Customer"}
                    size="xl"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="text-xl font-bold truncate">
                        {session.customer.name || "Guest Customer"}
                      </h3>
                      {session.converted ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Order Placed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200 animate-pulse">
                          Abandoned Checkout
                        </span>
                      )}
                      {session.isGuest ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Guest
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          Registered
                        </span>
                      )}
                    </div>
                    {session.customer.email && (
                      <p className="text-sm text-muted-foreground mb-1 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {session.customer.email}
                      </p>
                    )}
                    {session.customer.phone && (
                      <p className="text-sm text-zinc-600 mb-2 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {session.customer.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-3 mt-5">
                  <div className="bg-blue-50 rounded-xl p-3 text-center">
                    <ShoppingBag className="h-4 w-4 text-blue-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-blue-600">
                      {session.itemsCount}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Items Count
                    </p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-3 text-center">
                    <DollarSign className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-emerald-600">
                      {formatCurrency(session.totalPrice)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Potential Value
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-xl p-3 text-center">
                    <Clock className="h-4 w-4 text-purple-600 mx-auto mb-1" />
                    <p className="text-sm font-bold text-purple-600 truncate">
                      {formatDate(session.updatedAt)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Last Active
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Fill-up Data */}
              <div className="px-6 py-5 border-b border-border">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Checkout Form Progress
                </h4>
                <div className="rounded-xl border border-border overflow-hidden bg-card text-sm">
                  {[
                    {
                      label: "Delivery Address",
                      value: session.customer.address || "Not filled yet",
                      icon: MapPin,
                    },
                    {
                      label: "Apartment/Unit",
                      value: session.customer.apartment || "—",
                      icon: MapPin,
                    },
                    {
                      label: "Shipping Zone",
                      value: session.customer.shippingZone === "dhaka" ? "Inside Dhaka" : session.customer.shippingZone === "subDhaka" ? "Sub Dhaka" : "Outside Dhaka",
                      icon: MapPin,
                    },
                    {
                      label: "Payment Method",
                      value: session.customer.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment",
                      icon: CreditCard,
                    },
                    {
                      label: "Coupon Code Used",
                      value: session.customer.couponCode || "None applied",
                      icon: Tag,
                      valueClass: session.customer.couponCode ? "text-emerald-600 font-semibold" : "",
                    },
                  ].map((row, i) => (
                    <div
                      key={row.label}
                      className={`flex items-start justify-between px-4 py-3 ${
                        i % 2 === 0 ? "bg-muted/20" : "bg-transparent"
                      }`}
                    >
                      <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
                        <row.icon className="h-3.5 w-3.5 opacity-60" />
                        {row.label}
                      </span>
                      <span className={`text-right font-medium max-w-sm break-words ${row.valueClass || ""}`}>
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Items List */}
              <div className="px-6 py-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Products in Checkout Cart ({session.items.length})
                </h4>
                <div className="space-y-3">
                  {session.items.map((item) => (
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
                  {session.items.length === 0 && (
                    <div className="text-center py-4 text-muted-foreground text-sm">
                      No items currently in this cart
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recovery Action */}
            {!session.converted && session.customer.email && (
              <div className="px-6 py-4 border-t border-border shrink-0 bg-card">
                <Button className="w-full gap-2">
                  <Mail className="h-4 w-4" />
                  Send Abandoned Checkout Recovery Email
                </Button>
              </div>
            )}

            {session.converted && (
              <div className="px-6 py-4 border-t border-border shrink-0 bg-emerald-50/50 flex items-center justify-between text-sm">
                <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4" />
                  Converted to Order
                </span>
                <span className="font-bold text-primary">
                  Order #{session.orderNumber}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CheckoutSessionsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [sessions, setSessions] = useState<CheckoutSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [filterConversion, setFilterConversion] = useState("all");
  const [filterUserType, setFilterUserType] = useState("all");
  const [selectedSession, setSelectedSession] = useState<CheckoutSession | null>(null);

  const debouncedSearch = useDebounce(searchInput, 400);

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await customersService.getActiveCheckouts();
      if (result.data) {
        setSessions(result.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions();
    }
  }, [isAuthenticated, loadSessions]);

  // Client side filtering & search
  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      // Filter by conversion
      if (filterConversion === "converted" && !session.converted) return false;
      if (filterConversion === "abandoned" && session.converted) return false;

      // Filter by user type
      if (filterUserType === "registered" && session.isGuest) return false;
      if (filterUserType === "guest" && !session.isGuest) return false;

      // Search matching
      if (debouncedSearch) {
        const query = debouncedSearch.toLowerCase();
        const matchesName = session.customer.name?.toLowerCase().includes(query) || false;
        const matchesEmail = session.customer.email?.toLowerCase().includes(query) || false;
        const matchesPhone = session.customer.phone?.toLowerCase().includes(query) || false;
        const matchesProduct = session.items.some((item) =>
          item.productName.toLowerCase().includes(query)
        );
        return matchesName || matchesEmail || matchesPhone || matchesProduct;
      }

      return true;
    });
  }, [sessions, filterConversion, filterUserType, debouncedSearch]);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage } =
    usePagination({ totalItems: filteredSessions.length, itemsPerPage: 20 });

  const paginatedSessions = filteredSessions.slice(startIndex, endIndex);

  // Compute stats metrics
  const metrics = useMemo(() => {
    const total = filteredSessions.length;
    const converted = filteredSessions.filter((s) => s.converted).length;
    const abandoned = total - converted;
    const rate = total > 0 ? Math.round((converted / total) * 100) : 0;
    const potentialValue = filteredSessions.reduce((sum, s) => sum + s.totalPrice, 0);

    return {
      total,
      converted,
      abandoned,
      rate,
      potentialValue,
    };
  }, [filteredSessions]);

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
        {/* KPI metrics */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <KPICard
            title="Checkout Sessions"
            value={metrics.total}
            trend="up"
            icon={ShoppingBag}
            description="Active checkout entries"
          />
          <KPICard
            title="Abandoned Checkouts"
            value={metrics.abandoned}
            trend="down"
            icon={AlertCircle}
            description="Failed to place order"
          />
          <KPICard
            title="Converted Checkouts"
            value={metrics.converted}
            trend="up"
            icon={CheckCircle}
            description="Placed order successfully"
          />
          <KPICard
            title="Checkout Conversion Rate"
            value={`${metrics.rate}%`}
            trend="up"
            icon={TrendingUp}
            description="Conversion efficiency"
          />
        </div>

        {/* Page Header */}
        <PageHeader
          title="Checkout Sessions"
          description="Monitor in real-time which customers are currently filling out checkout forms, what they typed, and if they place orders"
          actions={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={loadSessions}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          }
        />

        {/* Filters and search */}
        <div className="rounded-xl bg-card border border-border/50 p-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by name, email, or item..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select value={filterConversion} onValueChange={setFilterConversion}>
                <SelectTrigger className="w-40 h-9">
                  <SelectValue placeholder="Conversion Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="abandoned">Abandoned</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterUserType} onValueChange={setFilterUserType}>
                <SelectTrigger className="w-40 h-9">
                  <SelectValue placeholder="User Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="registered">Registered</SelectItem>
                  <SelectItem value="guest">Guest</SelectItem>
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
                `${filteredSessions.length.toLocaleString()} session${filteredSessions.length !== 1 ? "s" : ""}`
              )}
            </div>
          </div>
        </div>

        {/* Table of active checkout sessions */}
        <div className="rounded-xl bg-card border border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Customer Info
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Potential Value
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
                ) : paginatedSessions.length > 0 ? (
                  paginatedSessions.map((session) => (
                    <tr
                      key={session.sessionId}
                      className="border-t border-border hover:bg-muted/30 transition-colors cursor-pointer animate-in fade-in-50 duration-200"
                      onClick={() => setSelectedSession(session)}
                    >
                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <CustomerAvatar
                            name={session.customer.name || "Guest Customer"}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate max-w-44">
                              {session.customer.name || "Guest Customer"}
                            </p>
                            {session.customer.email && (
                              <p className="text-xs text-muted-foreground truncate max-w-44">
                                {session.customer.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1">
                          {session.converted ? (
                            <span className="inline-flex items-center w-fit gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Placed Order
                            </span>
                          ) : (
                            <span className="inline-flex items-center w-fit gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                              Abandoned
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground font-medium">
                            {session.isGuest ? "Guest Session" : "Registered User"}
                          </span>
                        </div>
                      </td>

                      {/* Progress / Form Fill Details */}
                      <td className="py-3 px-4">
                        <div className="text-xs text-muted-foreground max-w-xs truncate">
                          {session.customer.address ? (
                            <span className="text-zinc-800 font-medium">Address Filled ✓</span>
                          ) : session.customer.phone ? (
                            <span className="text-zinc-600">Phone Filled</span>
                          ) : (
                            <span>Started checkout</span>
                          )}
                          {session.customer.couponCode && (
                            <span className="ml-1.5 inline-flex items-center px-1.5 py-0.2 bg-emerald-50 text-emerald-600 rounded border border-emerald-100 text-[9px] font-medium">
                              {session.customer.couponCode}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Potential Value */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">
                            {formatCurrency(session.totalPrice)}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {session.itemsCount} item{session.itemsCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5 opacity-50" />
                          {formatDateTime(session.updatedAt)}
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
                            setSelectedSession(session);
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
                        title="No checkout sessions found"
                        description="Modify filters or check back later."
                        icon="search"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination control */}
          {filteredSessions.length > itemsPerPage && (
            <div className="border-t border-border px-4 py-3 flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Showing {startIndex + 1} to{" "}
                {Math.min(endIndex, filteredSessions.length)} of{" "}
                {filteredSessions.length} sessions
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

      <CheckoutDetailDrawer
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </>
  );
}
