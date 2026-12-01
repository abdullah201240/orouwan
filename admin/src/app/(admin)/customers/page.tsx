"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import {
  Search,
  Users,
  UserCheck,
  TrendingUp,
  ShoppingBag,
  Eye,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle,
  XCircle,
  Clock,
  Truck,
  Package,
  AlertCircle,
  MailCheck,
  MailX,
  Globe,
  Lock,
  ExternalLink,
  RefreshCw,
  CalendarDays,
  DollarSign,
  Star,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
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
import { DataTablePagination } from "@/components/common/DataTable/DataTablePagination";
import { usePagination } from "@/hooks/usePagination";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/context/AuthContext";
import {
  customersService,
  type CustomerSummary,
  type CustomerStats,
  type CustomerDetail,
  type CustomerOrder,
} from "@/services/customers.service";

// ─── Status Configs ───────────────────────────────────────────────────────────

const orderStatusConfig: Record<
  string,
  { label: string; color: string; bg: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pending: {
    label: "Pending",
    color: "text-amber-700",
    bg: "bg-amber-50 border-amber-200",
    icon: Clock,
  },
  confirmed: {
    label: "Confirmed",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
    icon: CheckCircle,
  },
  processing: {
    label: "Processing",
    color: "text-indigo-700",
    bg: "bg-indigo-50 border-indigo-200",
    icon: Package,
  },
  shipped: {
    label: "Shipped",
    color: "text-purple-700",
    bg: "bg-purple-50 border-purple-200",
    icon: Truck,
  },
  delivered: {
    label: "Delivered",
    color: "text-emerald-700",
    bg: "bg-emerald-50 border-emerald-200",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelled",
    color: "text-red-700",
    bg: "bg-red-50 border-red-200",
    icon: XCircle,
  },
};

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

function getProviderLabel(providerId: string): string {
  const map: Record<string, string> = {
    credential: "Email",
    google: "Google",
    facebook: "Facebook",
    github: "GitHub",
  };
  return map[providerId] || providerId;
}

function getProviderColor(providerId: string): string {
  const map: Record<string, string> = {
    credential: "bg-slate-100 text-slate-700 border-slate-200",
    google: "bg-blue-50 text-blue-700 border-blue-200",
    facebook: "bg-indigo-50 text-indigo-700 border-indigo-200",
    github: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return map[providerId] || "bg-gray-100 text-gray-700 border-gray-200";
}

// ─── Avatar Component ─────────────────────────────────────────────────────────

function CustomerAvatar({
  customer,
  size = "md",
}: {
  customer: { name: string; image?: string | null; email: string };
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeMap = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };
  const imgSizeMap = { sm: 32, md: 40, lg: 56, xl: 80 };

  // Use deterministic color based on name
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
    customer.name
      .split("")
      .reduce((acc, c) => acc + c.charCodeAt(0), 0) % colors.length;
  const bgColor = colors[colorIdx];

  if (customer.image) {
    return (
      <div
        className={`${sizeMap[size]} rounded-full overflow-hidden shrink-0 ring-2 ring-border`}
      >
        <Image
          src={customer.image}
          alt={customer.name}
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
      {getInitials(customer.name)}
    </div>
  );
}

// ─── Customer Detail Drawer ───────────────────────────────────────────────────

function CustomerDetailDrawer({
  customerId,
  onClose,
}: {
  customerId: string | null;
  onClose: () => void;
}) {
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "orders" | "account">(
    "overview"
  );

  useEffect(() => {
    if (!customerId) {
      setCustomer(null);
      return;
    }
    setLoading(true);
    setActiveTab("overview");
    customersService.getCustomerById(customerId).then(({ data }) => {
      setCustomer(data || null);
      setLoading(false);
    });
  }, [customerId]);

  const isOpen = !!customerId;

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
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Customer Profile</h2>
              <p className="text-xs text-muted-foreground">
                Full account details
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

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !customer ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            Customer not found
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Profile Hero Section */}
            <div className="px-6 py-6 bg-gradient-to-br from-primary/5 via-transparent to-transparent border-b border-border">
              <div className="flex items-start gap-4">
                <CustomerAvatar customer={customer} size="xl" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="text-xl font-bold truncate">
                      {customer.name}
                    </h3>
                    {customer.emailVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                        <MailCheck className="h-3 w-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                        <MailX className="h-3 w-3" />
                        Unverified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {customer.email}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {(customer.providers || []).map((p) => (
                      <span
                        key={p}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getProviderColor(p)}`}
                      >
                        {p === "credential" ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : (
                          <Globe className="h-2.5 w-2.5" />
                        )}
                        {getProviderLabel(p)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-4 gap-3 mt-5">
                {[
                  {
                    label: "Total Orders",
                    value: customer.totalOrders,
                    icon: ShoppingBag,
                    color: "text-blue-600",
                    bg: "bg-blue-50",
                  },
                  {
                    label: "Lifetime Value",
                    value: formatCurrency(customer.lifetimeValue),
                    icon: DollarSign,
                    color: "text-emerald-600",
                    bg: "bg-emerald-50",
                  },
                  {
                    label: "Avg. Order",
                    value: formatCurrency(customer.avgOrderValue),
                    icon: Star,
                    color: "text-amber-600",
                    bg: "bg-amber-50",
                  },
                  {
                    label: "Delivered",
                    value: customer.deliveredOrders,
                    icon: CheckCircle,
                    color: "text-violet-600",
                    bg: "bg-violet-50",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`${stat.bg} rounded-xl p-3 text-center`}
                  >
                    <stat.icon
                      className={`h-4 w-4 ${stat.color} mx-auto mb-1`}
                    />
                    <p className={`text-sm font-bold ${stat.color}`}>
                      {stat.value}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border px-6 shrink-0 bg-card">
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "orders", label: `Orders (${customer.totalOrders})` },
                  { id: "account", label: "Account Info" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="px-6 py-5 space-y-4">
              {activeTab === "overview" && (
                <OverviewTab customer={customer} />
              )}
              {activeTab === "orders" && (
                <OrdersTab orders={customer.orders} />
              )}
              {activeTab === "account" && (
                <AccountTab customer={customer} />
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ customer }: { customer: CustomerDetail }) {
  const recentOrders = customer.orders.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Profile Info */}
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Profile Information
        </h4>
        <div className="rounded-xl border border-border overflow-hidden">
          {[
            { label: "Full Name", value: customer.name },
            { label: "Email Address", value: customer.email },
            {
              label: "Email Verified",
              value: customer.emailVerified ? "Yes ✓" : "No ✗",
              valueClass: customer.emailVerified
                ? "text-emerald-600 font-semibold"
                : "text-red-600 font-semibold",
            },
            { label: "Member Since", value: formatDate(customer.createdAt) },
            {
              label: "Last Updated",
              value: formatDate(customer.updatedAt),
            },
            {
              label: "Active Sessions",
              value: customer.activeSessions > 0
                ? `${customer.activeSessions} active`
                : "No active sessions",
              valueClass:
                customer.activeSessions > 0
                  ? "text-emerald-600 font-semibold"
                  : "text-muted-foreground",
            },
          ].map((row, i) => (
            <div
              key={row.label}
              className={`flex items-center justify-between px-4 py-3 text-sm ${
                i % 2 === 0 ? "bg-muted/30" : "bg-transparent"
              }`}
            >
              <span className="text-muted-foreground font-medium">
                {row.label}
              </span>
              <span className={`font-medium ${row.valueClass || ""}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      {recentOrders.length > 0 && (
        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Recent Orders
          </h4>
          <div className="space-y-2">
            {recentOrders.map((order) => {
              const statusConf = orderStatusConfig[order.status] || {
                label: order.status,
                color: "text-gray-600",
                bg: "bg-gray-50 border-gray-200",
                icon: AlertCircle,
              };
              const StatusIcon = statusConf.icon;
              return (
                <div
                  key={order.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/30 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.createdAt)} · {order.items.length} item
                      {order.items.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold">
                      {formatCurrency(Number(order.total))}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusConf.bg} ${statusConf.color}`}
                    >
                      <StatusIcon className="h-2.5 w-2.5" />
                      {statusConf.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {recentOrders.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <ShoppingBag className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No orders yet</p>
        </div>
      )}
    </div>
  );
}

// ─── Orders Tab ───────────────────────────────────────────────────────────────

function OrdersTab({ orders }: { orders: CustomerOrder[] }) {
  if (orders.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <ShoppingBag className="h-12 w-12 mx-auto mb-3 opacity-20" />
        <p className="text-sm font-medium">No orders found</p>
        <p className="text-xs mt-1">This customer has not placed any orders yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const statusConf = orderStatusConfig[order.status] || {
          label: order.status,
          color: "text-gray-600",
          bg: "bg-gray-50 border-gray-200",
          icon: AlertCircle,
        };
        const StatusIcon = statusConf.icon;

        return (
          <div
            key={order.id}
            className="border border-border rounded-xl overflow-hidden"
          >
            {/* Order Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-b border-border">
              <div className="flex items-center gap-3">
                <p className="text-sm font-bold">{order.orderNumber}</p>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusConf.bg} ${statusConf.color}`}
                >
                  <StatusIcon className="h-2.5 w-2.5" />
                  {statusConf.label}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold">
                  {formatCurrency(Number(order.total))}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(order.createdAt)}
                </p>
              </div>
            </div>

            {/* Order Items */}
            <div className="px-4 py-3 space-y-2">
              {order.items.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3"
                >
                  {item.imageUrl ? (
                    <div className="w-12 h-14 rounded-lg overflow-hidden bg-muted shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        width={48}
                        height={56}
                        className="object-cover w-full h-full"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-14 rounded-lg bg-muted shrink-0 flex items-center justify-center">
                      <Package className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.color} · {item.size} · Qty: {item.quantity}
                    </p>
                    <p className="text-xs font-semibold mt-0.5">
                      {formatCurrency(Number(item.totalPrice))}
                    </p>
                  </div>
                </div>
              ))}
              {order.items.length > 3 && (
                <p className="text-xs text-muted-foreground text-center py-1">
                  +{order.items.length - 3} more items
                </p>
              )}
            </div>

            {/* Order Footer */}
            <div className="px-4 py-2.5 bg-muted/20 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-4">
                <span>
                  Payment:{" "}
                  <span className="font-semibold capitalize">
                    {order.paymentMethod === "cod"
                      ? "Cash on Delivery"
                      : "Online"}
                  </span>
                </span>
                <span>
                  Shipping: {formatCurrency(Number(order.shippingCost))}
                </span>
                {Number(order.discount) > 0 && (
                  <span className="text-emerald-600">
                    Discount: -{formatCurrency(Number(order.discount))}
                  </span>
                )}
              </div>
              {order.deliveredAt && (
                <span className="text-emerald-600 font-medium">
                  Delivered {formatDate(order.deliveredAt)}
                </span>
              )}
              {order.cancelledAt && (
                <span className="text-red-600 font-medium">
                  Cancelled {formatDate(order.cancelledAt)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Account Info Tab ─────────────────────────────────────────────────────────

function AccountTab({ customer }: { customer: CustomerDetail }) {
  return (
    <div className="space-y-6">
      {/* Auth Providers */}
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Authentication Methods
        </h4>
        <div className="space-y-2">
          {customer.accounts.map((account) => (
            <div
              key={account.id}
              className="flex items-center gap-3 p-3 rounded-xl border border-border"
            >
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                {account.providerId === "credential" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Globe className="h-4 w-4" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {getProviderLabel(account.providerId)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Connected {formatDate(account.createdAt)}
                </p>
              </div>
              <span
                className={`ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getProviderColor(account.providerId)}`}
              >
                Active
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Active Sessions */}
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Active Sessions ({customer.sessions.length})
        </h4>
        {customer.sessions.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm border border-border rounded-xl">
            No active sessions
          </div>
        ) : (
          <div className="space-y-2">
            {customer.sessions.map((session) => (
              <div
                key={session.id}
                className="p-3 rounded-xl border border-border bg-muted/20"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-semibold">
                    {session.ipAddress || "Unknown IP"}
                  </p>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Active
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {session.userAgent || "Unknown browser"}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Started {formatDateTime(session.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account Timeline */}
      <section>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Account Timeline
        </h4>
        <div className="relative pl-5 space-y-4">
          <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-border" />
          {[
            {
              label: "Account Created",
              date: customer.createdAt,
              icon: Users,
              color: "bg-blue-500",
            },
            ...(customer.orders.length > 0
              ? [
                  {
                    label: "First Order Placed",
                    date: customer.orders[customer.orders.length - 1].createdAt,
                    icon: ShoppingBag,
                    color: "bg-emerald-500",
                  },
                  {
                    label: "Latest Order",
                    date: customer.orders[0].createdAt,
                    icon: Package,
                    color: "bg-violet-500",
                  },
                ]
              : []),
          ].map((event) => (
            <div key={event.label} className="flex items-start gap-3">
              <div
                className={`w-4 h-4 rounded-full ${event.color} flex items-center justify-center shrink-0 -ml-2 mt-0.5 ring-2 ring-background`}
              >
                <event.icon className="h-2 w-2 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium">{event.label}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(event.date)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ─── Sort Icon ────────────────────────────────────────────────────────────────

function SortIcon({
  field,
  currentSort,
  currentOrder,
}: {
  field: string;
  currentSort: string;
  currentOrder: "asc" | "desc";
}) {
  if (currentSort !== field)
    return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40 inline" />;
  return currentOrder === "asc" ? (
    <ArrowUp className="h-3 w-3 ml-1 text-primary inline" />
  ) : (
    <ArrowDown className="h-3 w-3 ml-1 text-primary inline" />
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CustomersPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [verified, setVerified] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );
  const [serverPage, setServerPage] = useState(1);

  const debouncedSearch = useDebounce(searchInput, 400);

  const { currentPage, itemsPerPage, totalPages, startIndex, endIndex, goToPage, setItemsPerPage, getPageNumbers } =
    usePagination({ totalItems: customers.length, itemsPerPage: 20 });

  const paginatedCustomers = customers.slice(startIndex, endIndex);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    try {
      const [customersResult, statsResult] = await Promise.all([
        customersService.getCustomers({
          page: serverPage,
          limit: 100, // Load a chunk for client-side pagination
          search: debouncedSearch || undefined,
          sortBy,
          sortOrder,
          verified: verified !== "all" ? verified : undefined,
        }),
        stats === null ? customersService.getCustomerStats() : Promise.resolve({ data: stats }),
      ]);

      if (customersResult.data) {
        setCustomers(customersResult.data.customers);
        setTotalCustomers(customersResult.data.total);
      }
      if (statsResult.data && stats === null) {
        setStats(statsResult.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, sortBy, sortOrder, verified, serverPage, stats]);

  useEffect(() => {
    if (isAuthenticated) {
      loadCustomers();
    }
  }, [isAuthenticated, loadCustomers]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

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
            title="Total Customers"
            value={stats?.totalCustomers ?? "—"}
            trend="up"
            icon={Users}
            description="Registered accounts"
          />
          <KPICard
            title="Active Customers"
            value={stats?.activeCustomers ?? "—"}
            trend="up"
            icon={UserCheck}
            description="Have placed orders"
          />
          <KPICard
            title="New This Month"
            value={stats?.newThisMonth ?? "—"}
            trend="up"
            icon={TrendingUp}
            description="Joined this month"
          />
          <KPICard
            title="Avg. Order Value"
            value={
              stats?.averageOrderValue
                ? formatCurrency(Math.round(stats.averageOrderValue))
                : "—"
            }
            trend="up"
            icon={DollarSign}
            description="Per order average"
          />
        </div>

        {/* Page Header */}
        <PageHeader
          title="Customers"
          description={`Manage all ${totalCustomers.toLocaleString()} registered customer accounts`}
          actions={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => {
                setStats(null);
                loadCustomers();
              }}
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
                placeholder="Search by name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select value={verified} onValueChange={setVerified}>
                <SelectTrigger className="w-44 h-9">
                  <SelectValue placeholder="Email Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  <SelectItem value="true">Email Verified</SelectItem>
                  <SelectItem value="false">Email Unverified</SelectItem>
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
                `${totalCustomers.toLocaleString()} customer${totalCustomers !== 1 ? "s" : ""}`
              )}
            </div>
          </div>
        </div>

        {/* Customers Table */}
        <div className="rounded-xl bg-card border border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Customer
                  </th>
                  <th
                    className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden md:table-cell cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("createdAt")}
                  >
                    Joined
                    <SortIcon
                      field="createdAt"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                    />
                  </th>
                  <th
                    className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort("totalOrders")}
                  >
                    Orders
                    <SortIcon
                      field="totalOrders"
                      currentSort={sortBy}
                      currentOrder={sortOrder}
                    />
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden lg:table-cell">
                    Lifetime Value
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">
                    Last Order
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider hidden xl:table-cell">
                    Provider
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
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
                      {[...Array(6)].map((_, j) => (
                        <td
                          key={j}
                          className="py-3 px-4 hidden md:table-cell"
                        >
                          <div className="h-3 w-20 bg-muted rounded animate-pulse" />
                        </td>
                      ))}
                      <td className="py-3 px-4">
                        <div className="h-3 w-16 bg-muted rounded animate-pulse ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : paginatedCustomers.length > 0 ? (
                  paginatedCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="border-t border-border hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => setSelectedCustomerId(customer.id)}
                    >
                      {/* Customer Cell */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <CustomerAvatar customer={customer} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate max-w-40">
                              {customer.name}
                            </p>
                            <p className="text-xs text-muted-foreground truncate max-w-40">
                              {customer.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Joined */}
                      <td className="py-3 px-4 text-sm text-muted-foreground hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 opacity-50" />
                          {formatDate(customer.createdAt)}
                        </div>
                      </td>

                      {/* Orders */}
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                              customer.totalOrders > 0
                                ? "bg-blue-100 text-blue-700"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {customer.totalOrders}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {customer.totalOrders === 1 ? "order" : "orders"}
                          </span>
                        </div>
                      </td>

                      {/* Lifetime Value */}
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <span
                          className={`text-sm font-semibold ${
                            customer.lifetimeValue > 0
                              ? "text-emerald-600"
                              : "text-muted-foreground"
                          }`}
                        >
                          {customer.lifetimeValue > 0
                            ? formatCurrency(customer.lifetimeValue)
                            : "—"}
                        </span>
                      </td>

                      {/* Last Order */}
                      <td className="py-3 px-4 text-xs text-muted-foreground hidden xl:table-cell">
                        {customer.lastOrderDate ? (
                          <div>
                            <p>{formatDate(customer.lastOrderDate)}</p>
                            {customer.lastOrderStatus && (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold border mt-0.5 ${
                                  (
                                    orderStatusConfig[customer.lastOrderStatus] || {
                                      bg: "bg-gray-50 border-gray-200",
                                      color: "text-gray-600",
                                    }
                                  ).bg
                                } ${
                                  (
                                    orderStatusConfig[customer.lastOrderStatus] || {
                                      color: "text-gray-600",
                                    }
                                  ).color
                                }`}
                              >
                                {
                                  (
                                    orderStatusConfig[
                                      customer.lastOrderStatus
                                    ] || { label: customer.lastOrderStatus }
                                  ).label
                                }
                              </span>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* Provider */}
                      <td className="py-3 px-4 hidden xl:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {customer.providers.map((p) => (
                            <span
                              key={p}
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold border ${getProviderColor(p)}`}
                            >
                              {p === "credential" ? (
                                <Lock className="h-2 w-2" />
                              ) : (
                                <Globe className="h-2 w-2" />
                              )}
                              {getProviderLabel(p)}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Email Verification Status */}
                      <td className="py-3 px-4">
                        {customer.emailVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <MailCheck className="h-2.5 w-2.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <MailX className="h-2.5 w-2.5" />
                            Pending
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCustomerId(customer.id);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        icon="search"
                        title="No customers found"
                        description="Try adjusting your search or filters"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {customers.length > 0 && (
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              itemsPerPage={itemsPerPage}
              totalItems={customers.length}
              startIndex={startIndex}
              endIndex={endIndex}
              onPageChange={goToPage}
              onItemsPerPageChange={setItemsPerPage}
              getPageNumbers={getPageNumbers}
            />
          )}
        </div>
      </div>

      {/* Customer Detail Drawer */}
      <CustomerDetailDrawer
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
      />
    </>
  );
}
