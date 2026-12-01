"use client";

import { useEffect, useState, use, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  MapPin,
  CheckCircle,
  Clock,
  Truck,
  Copy,
  Package,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { getOrderById } from "@/services/order.service";
import { getCookie } from "@/lib/cookies";
import Price from "@/components/common/Price";
import type { LucideIcon } from "lucide-react";
import type { OrderResponse } from "@/services/order.service";

const statusConfig: Record<
  string,
  {
    color: string;
    bg: string;
    borderColor: string;
    icon: LucideIcon;
    label: string;
  }
> = {
  pending: {
    color: "text-yellow-600",
    bg: "bg-yellow-50",
    borderColor: "border-yellow-200",
    icon: Clock,
    label: "Pending",
  },
  confirmed: {
    color: "text-blue-600",
    bg: "bg-blue-50",
    borderColor: "border-blue-200",
    icon: CheckCircle,
    label: "Confirmed",
  },
  processing: {
    color: "text-purple-600",
    bg: "bg-purple-50",
    borderColor: "border-purple-200",
    icon: Clock,
    label: "Processing",
  },
  shipped: {
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    borderColor: "border-indigo-200",
    icon: Truck,
    label: "Shipped",
  },
  delivered: {
    color: "text-green-600",
    bg: "bg-green-50",
    borderColor: "border-green-200",
    icon: CheckCircle,
    label: "Delivered",
  },
  cancelled: {
    color: "text-red-600",
    bg: "bg-red-50",
    borderColor: "border-red-200",
    icon: CheckCircle,
    label: "Cancelled",
  },
};

const timelineSteps = [
  { status: "pending", label: "Order Placed", icon: Clock },
  { status: "confirmed", label: "Confirmed", icon: CheckCircle },
  { status: "processing", label: "Processing", icon: Package },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "delivered", label: "Delivered", icon: CheckCircle },
];

export default function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = resolvedParams.orderId;

  const [copied, setCopied] = useState(false);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const copiedTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const sessionId =
          getCookie("cart_session_id") ||
          (typeof window !== "undefined"
            ? localStorage.getItem("cart_session_id")
            : null) ||
          undefined;
        const { data } = await getOrderById(orderId, sessionId);
        if (data) {
          setOrder(data);
        }
      } catch {
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  if (loading) {
    return (
      <>
        <Header forceSolid />
        <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (!order) {
    return (
      <>
        <Header forceSolid />
        <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
          <div className="text-center px-4">
            <h1 className="text-2xl font-bold mb-4">Order not found</h1>
            <Link
              href="/orders"
              className="inline-block bg-primary text-white px-8 py-3 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors"
            >
              Back to Orders
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const status = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.orderNumber);
    setCopied(true);
    
    // Clear any existing timeout
    if (copiedTimeoutRef.current) {
      clearTimeout(copiedTimeoutRef.current);
    }
    
    // Set new timeout with cleanup
    copiedTimeoutRef.current = setTimeout(() => {
      setCopied(false);
      copiedTimeoutRef.current = null;
    }, 2000);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusIndex = (status: string) => {
    const statuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
    ];
    return statuses.indexOf(status);
  };

  const currentStatusIndex = getStatusIndex(order.status);

  return (
    <>
      <Header forceSolid />

      <div className="min-h-screen bg-white pt-15">
        <div className="w-full px-4 md:px-8 py-8 md:py-12">
          {/* Back Button & Header */}
          <div className="mb-8">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-zinc-600 hover:text-primary transition-colors mb-6"
            >
              <ArrowLeft size={14} />
              Back to My Orders
            </Link>

            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-black">
                    Order Details
                  </h1>
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 ${status.bg} border ${status.borderColor}`}
                  >
                    <StatusIcon size={16} className={status.color} />
                    <span className={`text-xs font-bold ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-zinc-600">
                    Order Number: {order.orderNumber}
                  </p>
                  <button
                    onClick={copyOrderId}
                    className="p-1 hover:bg-zinc-100 rounded transition-colors"
                    aria-label="Copy order number"
                  >
                    <Copy size={14} className="text-zinc-500" />
                  </button>
                  {copied && (
                    <span className="text-xs text-green-600 font-medium">
                      Copied!
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
            {/* Left: Main Content */}
            <div className="space-y-6">
              {/* Order Timeline */}
              <div className="bg-zinc-50 p-6">
                <h2 className="text-sm font-bold tracking-wider uppercase mb-6">
                  Order Progress
                </h2>
                <div className="space-y-0">
                  {timelineSteps.map((step, index) => {
                    const isCompleted =
                      index <= currentStatusIndex &&
                      order.status !== "cancelled";
                    const isLast = index === timelineSteps.length - 1;

                    return (
                      <div key={step.status} className="flex gap-4">
                        {/* Timeline Line */}
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              isCompleted
                                ? "bg-primary text-white"
                                : "bg-zinc-200 text-zinc-400"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle size={16} />
                            ) : (
                              <div className="w-2 h-2 bg-current rounded-full" />
                            )}
                          </div>
                          {!isLast && (
                            <div
                              className={`w-0.5 h-12 ${
                                isCompleted ? "bg-black" : "bg-zinc-200"
                              }`}
                            />
                          )}
                        </div>

                        {/* Timeline Content */}
                        <div className="flex-1 pb-8">
                          <p
                            className={`text-sm font-semibold ${
                              isCompleted ? "text-black" : "text-zinc-400"
                            }`}
                          >
                            {step.label}
                          </p>
                          {index === currentStatusIndex &&
                            order.status !== "cancelled" && (
                              <p className="text-xs text-zinc-500 mt-1">
                                {formatDate(order.updatedAt)}
                              </p>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Items */}
              <div className="bg-zinc-50 p-6">
                <h2 className="text-sm font-bold tracking-wider uppercase mb-6">
                  Items in Your Order
                </h2>
                <div className="space-y-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 bg-white">
                      {item.imageUrl && (
                        <div className="relative w-20 h-24 bg-zinc-100 shrink-0">
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 80px, 80px"
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-black leading-snug line-clamp-2">
                          {item.productName}
                        </h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-zinc-600">
                          <span>Size: {item.size}</span>
                          <span>Qty: {item.quantity}</span>
                        </div>
                        <div className="text-sm font-semibold text-black mt-2">
                          <Price amount={Number(item.totalPrice)} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-zinc-50 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin size={18} className="text-zinc-700" />
                  <h2 className="text-sm font-bold tracking-wider uppercase">
                    Shipping Address
                  </h2>
                </div>
                <div className="text-sm text-zinc-700 space-y-1">
                  <p className="font-semibold">{order.customerName}</p>
                  <p>{order.shippingAddress.address}</p>
                  {order.shippingAddress.apartment && (
                    <p>{order.shippingAddress.apartment}</p>
                  )}
                  <p>
                    {order.shippingAddress.shippingZone === 'dhaka' && 'Inside Dhaka'}
                    {order.shippingAddress.shippingZone === 'subDhaka' && 'Sub Dhaka'}
                    {order.shippingAddress.shippingZone === 'outsideDhaka' && 'Outside Dhaka'}
                  </p>
                  <p className="mt-2">Phone: {order.customerPhone}</p>
                  <p>Email: {order.customerEmail}</p>
                </div>
              </div>
            </div>

            {/* Right: Sidebar */}
            <div className="space-y-6">
              {/* Order Info Card */}
              <div className="bg-zinc-50 p-6">
                <h2 className="text-sm font-bold tracking-wider uppercase mb-4">
                  Order Information
                </h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Order Date</span>
                    <span className="font-medium text-black">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Payment Method</span>
                    <span className="font-medium text-black">
                      {order.paymentMethod === "cod"
                        ? "Cash on Delivery"
                        : "Online Payment"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Payment Status</span>
                    <span className="font-medium text-black capitalize">
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tracking Information */}
              {order.trackingNumber && (
                <div className="bg-zinc-50 p-6">
                  <h2 className="text-sm font-bold tracking-wider uppercase mb-4">
                    Tracking Information
                  </h2>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-zinc-600 mb-1">
                        Tracking Number
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-black">
                          {order.trackingNumber}
                        </p>
                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(order.trackingNumber!)
                          }
                          className="p-1 hover:bg-zinc-100 rounded transition-colors"
                        >
                          <Copy size={14} className="text-zinc-500" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pricing Summary */}
              <div className="bg-zinc-50 p-6">
                <h2 className="text-sm font-bold tracking-wider uppercase mb-4">
                  Price Details
                </h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Subtotal</span>
                    <span className="font-medium text-black">
                      <Price amount={Number(order.subtotal)} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Shipping</span>
                    <span className="font-medium text-black">
                      {Number(order.shippingCost) === 0 ? (
                        <span className="text-green-600">FREE</span>
                      ) : (
                        <Price amount={Number(order.shippingCost)} />
                      )}
                    </span>
                  </div>
                  {Number(order.discount) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Discount</span>
                      <span className="font-medium text-green-600">
                        -<Price amount={Number(order.discount)} />
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-zinc-100 my-4"></div>

                <div className="flex justify-between text-base font-bold">
                  <span className="text-black">Total</span>
                  <span className="text-black">
                    <Price amount={Number(order.total)} />
                  </span>
                </div>
              </div>

              {/* Customer Support */}
              <div className="bg-zinc-100 p-6">
                <h3 className="text-sm font-bold tracking-wider uppercase mb-3">
                  Need Help?
                </h3>
                <p className="text-xs text-zinc-600 mb-4 leading-relaxed">
                  If you have any questions about your order, our support team
                  is here to help.
                </p>
                <div className="space-y-2">
                  <Link
                    href="/contact"
                    className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-primary text-white text-xs font-bold tracking-wider uppercase hover:bg-primary/90 transition-all"
                  >
                    Contact Support
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
}
