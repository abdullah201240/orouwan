"use client";

import { useState } from "react";
import { Package, Search, MapPin, Clock, Truck, CheckCircle, XCircle } from "lucide-react";
import { apiGet } from "@/lib/api-client";
import Price from "@/components/common/Price";

interface OrderItem {
  id: string;
  productName: string;
  variantName: string;
  size: string;
  color: string;
  imageUrl?: string;
  quantity: number;
  price: number;
  totalPrice: number;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  trackingNumber?: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  shippingCost: number;
  items: OrderItem[];
  shippingAddress: {
    address: string;
    apartment?: string;
    shippingZone?: string;
  };
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
}

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Package },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'processing', label: 'Processing', icon: Clock },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: MapPin },
];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  confirmed: 'bg-blue-100 text-blue-800 border-blue-300',
  processing: 'bg-purple-100 text-purple-800 border-purple-300',
  shipped: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  delivered: 'bg-green-100 text-green-800 border-green-300',
  cancelled: 'bg-red-100 text-red-800 border-red-300',
};

export default function OrderTrackingClient() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [trackingMode, setTrackingMode] = useState<"email" | "phone">("email");
  const [phoneFocus, setPhoneFocus] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);

    try {
      let url = `/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}`;
      if (trackingMode === "email") {
        url += `&email=${encodeURIComponent(email.trim().toLowerCase())}`;
      } else {
        url += `&phone=${encodeURIComponent(phone.trim())}`;
      }

      // Search for order using the secure public track endpoint
      const response = await apiGet<Order>(url);
      
      if (!response) {
        setError("Order not found. Please check your order details and try again.");
        return;
      }

      setOrder(response);
    } catch (err) {
      setError("Order not found or contact details do not match this order. Please check and try again.");
      console.error("Order tracking error:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIndex = (status: string) => {
    return STATUS_STEPS.findIndex(step => step.key === status);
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

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Track Your Order
          </h1>
          <p className="text-gray-600 mb-8">
            Enter your order number and email or phone number to track your order status.
          </p>

          {/* Tracking Form */}
          <div className="bg-gray-50 p-6 mb-8 border border-zinc-100 rounded-xl">
            {/* Tab Selector */}
            <div className="flex border-b border-zinc-200 mb-6">
              <button
                type="button"
                onClick={() => {
                  setTrackingMode("email");
                  setError("");
                }}
                className={`px-6 py-3 text-xs font-bold tracking-widest uppercase transition-all border-b-2 ${
                  trackingMode === "email"
                    ? "border-[#6B9E8B] text-[#6B9E8B]"
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Track by Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackingMode("phone");
                  setError("");
                }}
                className={`px-6 py-3 text-xs font-bold tracking-widest uppercase transition-all border-b-2 ${
                  trackingMode === "phone"
                    ? "border-[#6B9E8B] text-[#6B9E8B]"
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Track by Phone
              </button>
            </div>

            <form onSubmit={handleTrackOrder}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-xs font-semibold mb-2 text-zinc-700">
                    Order Number *
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="e.g., ORD-2024-001"
                    className="w-full px-4 py-2.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  {trackingMode === "email" ? (
                    <>
                      <label className="block text-xs font-semibold mb-2 text-zinc-700">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="w-full px-4 py-2.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white rounded-lg"
                        required
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-xs font-semibold mb-2 text-zinc-700">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <div className={`absolute left-0 top-0 bottom-0 flex items-center px-3 border-r ${
                          phoneFocus 
                            ? 'border-black bg-zinc-50' 
                            : 'border-zinc-200 bg-zinc-50'
                        } rounded-l-lg`}>
                          <span className="text-sm mr-1.5">🇧🇩</span>
                          <span className="text-xs font-semibold text-zinc-700">+88</span>
                        </div>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          onFocus={() => setPhoneFocus(true)}
                          onBlur={() => setPhoneFocus(false)}
                          className="w-full pl-22 pr-3 py-2.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white rounded-lg"
                          placeholder="01XXX-XXXXXX"
                          maxLength={11}
                          required
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {error && (
                <div className="bg-red-50 text-red-700 px-4 py-3 mb-6 flex items-center gap-2 border border-red-100 rounded-lg">
                  <XCircle size={18} />
                  <span className="text-sm font-medium">{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full md:w-auto px-8 py-3 bg-[#6B9E8B] text-white text-xs font-bold tracking-widest uppercase hover:bg-[#5a8a78] transition-colors rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Search size={16} />
                {loading ? "Tracking..." : "Track Order"}
              </button>
            </form>
          </div>

          {/* Order Details */}
          {order && (
            <div className="space-y-6">
              {/* Order Header */}
              <div className="bg-gray-50 p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-2xl font-bold mb-1">
                      Order #{order.orderNumber}
                    </h2>
                    <p className="text-sm text-gray-600">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`px-4 py-2 text-sm font-semibold ${
                      STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>

                {/* Tracking Number */}
                {order.trackingNumber && (
                  <div className="bg-white p-4">
                    <p className="text-sm text-gray-600 mb-1">Tracking Number</p>
                    <p className="text-lg font-semibold font-mono">{order.trackingNumber}</p>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              {order.status !== 'cancelled' && (
                <div className="bg-gray-50 p-6">
                  <h3 className="text-lg font-bold mb-6">Order Progress</h3>
                  <div className="relative">
                    {/* Progress Line */}
                    <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200">
                      <div
                        className="h-full bg-[#6B9E8B] transition-all duration-500"
                        style={{
                          width: `${(getStatusIndex(order.status) / (STATUS_STEPS.length - 1)) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Steps */}
                    <div className="relative flex justify-between">
                      {STATUS_STEPS.map((step, index) => {
                        const Icon = step.icon;
                        const isActive = index <= getStatusIndex(order.status);
                        const isCurrent = step.key === order.status;

                        return (
                          <div key={step.key} className="flex flex-col items-center flex-1">
                            <div
                              className={`w-10 h-10 flex items-center justify-center transition-all ${
                                isActive
                                  ? 'bg-[#6B9E8B] text-white'
                                  : 'bg-gray-200 text-gray-400'
                              } ${isCurrent ? 'ring-4 ring-[#6B9E8B] ring-opacity-30' : ''}`}
                            >
                              <Icon size={20} />
                            </div>
                            <p
                              className={`text-xs mt-2 text-center font-semibold ${
                                isActive ? 'text-[#6B9E8B]' : 'text-gray-500'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Cancelled Order */}
              {order.status === 'cancelled' && order.cancelReason && (
                <div className="bg-red-50 p-6">
                  <h3 className="text-lg font-bold text-red-800 mb-2">Order Cancelled</h3>
                  <p className="text-red-700">{order.cancelReason}</p>
                  {order.cancelledAt && (
                    <p className="text-sm text-red-600 mt-2">
                      Cancelled on {formatDate(order.cancelledAt)}
                    </p>
                  )}
                </div>
              )}

              {/* Order Items */}
              <div className="bg-gray-50 p-6">
                <h3 className="text-lg font-bold mb-4">Order Items</h3>
                <div className="space-y-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="bg-white p-4 flex gap-4">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-20 h-20 object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h4 className="font-semibold mb-1">{item.productName}</h4>
                        <p className="text-sm text-gray-600">
                          {item.variantName} • Size: {item.size} • Color: {item.color}
                        </p>
                        <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                        <div className="font-semibold mt-1">
                          <Price amount={item.totalPrice} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-gray-50 p-6">
                <h3 className="text-lg font-bold mb-4">Order Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span><Price amount={order.total} /></span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shipping</span>
                    <span><Price amount={order.shippingCost} /></span>
                  </div>
                  <div className="flex justify-between pt-2 font-bold text-base">
                    <span>Total</span>
                    <span><Price amount={order.total + order.shippingCost} /></span>
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-gray-50 p-6">
                <h3 className="text-lg font-bold mb-4">Shipping Address</h3>
                <div className="text-sm text-gray-700">
                  <p className="font-semibold mb-1">{order.customerName}</p>
                  <p>{order.customerPhone}</p>
                  <p>{order.shippingAddress.address}</p>
                  {order.shippingAddress.apartment && (
                    <p>{order.shippingAddress.apartment}</p>
                  )}
                  {order.shippingAddress.shippingZone && (
                    <p className="text-gray-600 mt-1">{order.shippingAddress.shippingZone}</p>
                  )}
                </div>
              </div>

              {/* Payment Info */}
              <div className="bg-gray-50 p-6">
                <h3 className="text-lg font-bold mb-4">Payment Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Method</span>
                    <span className="font-semibold">{order.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status</span>
                    <span className="font-semibold capitalize">{order.paymentStatus}</span>
                  </div>
                </div>
              </div>

              {/* Need Help */}
              <div className="bg-[#f0f5f2] p-6">
                <h3 className="text-lg font-bold mb-2">Need Help?</h3>
                <p className="text-sm text-gray-700 mb-4">
                  If you have any questions about your order, please contact us.
                </p>
                <a
                  href="/contact"
                  className="inline-block px-6 py-2 bg-[#6B9E8B] text-white font-semibold hover:bg-[#5a8a78] transition-colors"
                >
                  Contact Support
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
