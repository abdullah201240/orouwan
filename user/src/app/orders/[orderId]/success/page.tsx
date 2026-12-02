"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Package, ArrowRight } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { getOrderById } from "@/services/order.service";
import { getCookie } from "@/lib/cookies";
import Price from "@/components/common/Price";
import type { OrderResponse } from "@/services/order.service";
import { pushToDataLayer } from "@/components/seo/DataLayer";
import { getProducts } from "@/services/products.service";
import { transformProductsToCardData, type ProductCardData } from "@/lib/product-transformers";
import ProductCard from "@/components/product/ProductCard";

export default function OrderSuccessPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as string;
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<ProductCardData[]>([]);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await getProducts({ limit: 4, status: "active" });
        if (res.data) {
          const cardData = transformProductsToCardData(res.data);
          setSuggestions(cardData.slice(0, 4));
        }
      } catch (err) {
        console.warn("Failed to fetch success page recommendations:", err);
      }
    };
    fetchSuggestions();
  }, []);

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
  useEffect(() => {
    if (!order) return;

    const trackKey = `purchased_${order.id}`;
    if (typeof window !== "undefined" && !localStorage.getItem(trackKey)) {
      const shippingTierLabel =
        order.shippingAddress.shippingZone === 'dhaka'
          ? 'Inside Dhaka'
          : order.shippingAddress.shippingZone === 'subDhaka'
          ? 'Sub Dhaka'
          : 'Outside Dhaka';

      const paymentTypeLabel = order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment';

      pushToDataLayer({
        event: "purchase",
        ecommerce: {
          transaction_id: order.id,
          value: Number(order.total),
          currency: "BDT",
          shipping: Number(order.shippingCost),
          tax: 0,
          coupon: (order as any).couponCode || "",
          items: order.items.map((item) => ({
            item_id: String((item as unknown as { productId?: number | string }).productId || item.variantId || item.sku),
            item_name: item.productName,
            price: Number(item.price),
            quantity: item.quantity,
            item_brand: "Orouwan",
            item_variant: item.color ? `${item.color} / ${item.size}` : item.size,
            item_category: item.categoryName || item.categoryId || "",
          })),
        },
        // ─── Meta Pixel Parameters (Official Meta spec) ──────────────────
        // See: https://developers.facebook.com/docs/meta-pixel/reference
        //
        // GTM reads these ROOT-LEVEL fields as simple Data Layer Variables.
        // The `contents` array is the KEY field Meta uses for Dynamic Ads —
        // without it, Pixel only shows content_ids/value/currency.
        // Each item MUST have: id (string), quantity (int), item_price (float)
        //
        // eventID is used for server-side deduplication (Conversions API).
        eventID: `purchase_${order.id}_${Date.now()}`,
        content_ids: order.items.map((item) => String((item as unknown as { productId?: number | string }).productId || item.variantId || item.sku)),
        content_type: "product",
        content_name: order.items.length === 1
          ? order.items[0]?.productName || ""
          : order.items.map((i) => i.productName).join(", "),
        content_category: order.items[0]?.categoryName || order.items[0]?.categoryId || "",
        contents: order.items.map((item) => ({
          id: String((item as unknown as { productId?: number | string }).productId || item.variantId || item.sku),        // must match your Meta Catalog product ID
          quantity: item.quantity,                        // integer
          item_price: Number(item.price),                 // price per unit (NOT total)
        })),
        value: Number(order.total),
        currency: "BDT",
        num_items: order.items.reduce((sum, item) => sum + item.quantity, 0),
        order_id: String(order.id),
        // ─────────────────────────────────────────────────────────────────
        customer: {
          first_name: order.customerName.split(' ')[0] || "",
          last_name: order.customerName.split(' ').slice(1).join(' ') || "",
          full_name: order.customerName,
          email: order.customerEmail ? order.customerEmail.trim().toLowerCase() : "",
          phone: order.customerPhone ? (order.customerPhone.trim().startsWith('+') ? order.customerPhone.trim() : '+' + order.customerPhone.replace(/[\s\-()]/g, '')) : "",
          phone_digits: order.customerPhone ? order.customerPhone.replace(/\+/g, '').replace(/[\s\-()]/g, '') : "",
          address: order.shippingAddress.address,
          apartment: order.shippingAddress.apartment || "",
          shipping_zone: order.shippingAddress.shippingZone || "",
          shipping_label: shippingTierLabel,
          shipping_cost: Number(order.shippingCost),
          payment_type: paymentTypeLabel,
        },
        user_data: {
          external_id: order.userId || String(order.id),
          email_address: order.customerEmail ? order.customerEmail.trim().toLowerCase() : "",
          phone_number: order.customerPhone ? (order.customerPhone.trim().startsWith('+') ? order.customerPhone.trim() : '+' + order.customerPhone.replace(/[\s\-()]/g, '')) : "",
          phone_number_digits: order.customerPhone ? order.customerPhone.replace(/\+/g, '').replace(/[\s\-()]/g, '') : "",
          address: {
            first_name: order.customerName.split(' ')[0] || "",
            last_name: order.customerName.split(' ').slice(1).join(' ') || "",
            street: order.shippingAddress.address,
            city: order.shippingAddress.shippingZone === 'dhaka' ? 'Dhaka' : order.shippingAddress.shippingZone === 'subDhaka' ? 'Dhaka Region' : 'Bangladesh',
            country: 'BD',
          }
        }
      });
      localStorage.setItem(trackKey, "true");
    }
  }, [order]); // Only re-run when order data changes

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
              href="/collections/all"
              className="inline-block bg-primary text-white px-8 py-3 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: "Pending Confirmation",
      confirmed: "Confirmed",
      processing: "Processing",
      shipped: "Shipped",
      delivered: "Delivered",
      cancelled: "Cancelled",
      refunded: "Refunded",
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      processing: "bg-purple-100 text-purple-800",
      shipped: "bg-indigo-100 text-indigo-800",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      refunded: "bg-gray-100 text-gray-800",
    };
    return colorMap[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <>
      <Header forceSolid />
      <div className="min-h-screen bg-white py-8 pt-20">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Order Success details */}
            <div className="lg:col-span-7 space-y-4">
              {/* Success Header */}
              <div className="text-center lg:text-left mb-6">
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto lg:mx-0 mb-4 animate-bounce">
                  <Check size={28} className="text-green-600" strokeWidth={2.5} />
                </div>
                <h1 className="text-2xl font-bold mb-1.5 text-black">Order Confirmed!</h1>
                <p className="text-sm text-gray-600 mb-1">
                  Thank you for your purchase, {order.customerName}!
                </p>
                <p className="text-[12px] text-gray-500">
                  Order Number:{" "}
                  <span className="font-semibold text-black">
                    {order.orderNumber}
                  </span>
                </p>
              </div>

              {/* Order Status */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black">Order Status</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusColor(order.status)}`}
                  >
                    {getStatusText(order.status)}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-xs">
                  <Package size={14} className="text-gray-600 mt-0.5" />
                  <div>
                    <p className="text-gray-600 font-medium leading-relaxed">
                      {order.status === "pending" &&
                        "Your order is being reviewed. We will confirm it shortly."}
                      {order.status === "confirmed" &&
                        "Your order has been confirmed and will be processed soon."}
                      {order.status === "processing" &&
                        "Your order is being prepared for shipment."}
                      {order.status === "shipped" &&
                        "Your order has been shipped and is on its way!"}
                      {order.status === "delivered" &&
                        "Your order has been delivered successfully."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Order Details */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-3">Order Details</h3>

                {/* Items */}
                <div className="space-y-2.5 mb-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs">
                      <div className="flex-1">
                        <p className="font-medium text-black">{item.productName}</p>
                        <p className="text-zinc-500 text-[11px] mt-0.5">
                          Size: {item.size} × {item.quantity}
                        </p>
                      </div>
                      <div className="font-semibold text-black">
                        <Price amount={Number(item.price)} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100 my-3"></div>

                {/* Pricing */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="font-semibold text-black">
                      <Price amount={Number(order.subtotal)} />
                    </span>
                  </div>
                  {Number(order.discount) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Discount</span>
                      <span className="font-semibold text-emerald-600">
                        -<Price amount={Number(order.discount)} />
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Shipping</span>
                    <span className="font-semibold text-black">
                      {Number(order.shippingCost) === 0 ? (
                        <span className="text-emerald-600">FREE</span>
                      ) : (
                        <Price amount={Number(order.shippingCost)} />
                      )}
                    </span>
                  </div>
                  <div className="border-t border-gray-100 my-2"></div>
                  <div className="flex justify-between text-sm font-bold text-black">
                    <span>Total</span>
                    <span><Price amount={Number(order.total)} /></span>
                  </div>
                </div>
              </div>

              {/* Shipping & Payment Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-2.5">Shipping Address</h3>
                  <div className="text-xs text-zinc-600 space-y-1">
                    <p className="font-medium text-black">{order.customerName}</p>
                    <p>{order.shippingAddress.address}</p>
                    {order.shippingAddress.apartment && (
                      <p>{order.shippingAddress.apartment}</p>
                    )}
                    <p>
                      {order.shippingAddress.shippingZone === 'dhaka' && 'Inside Dhaka'}
                      {order.shippingAddress.shippingZone === 'subDhaka' && 'Sub Dhaka'}
                      {order.shippingAddress.shippingZone === 'outsideDhaka' && 'Outside Dhaka'}
                    </p>
                    <p className="mt-1.5">Phone: {order.customerPhone}</p>
                    {order.customerEmail && !order.customerEmail.includes("guest") && (
                      <p>Email: {order.customerEmail}</p>
                    )}
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-2.5">Payment Method</h3>
                  <div className="text-xs text-zinc-600">
                    <p className="font-semibold text-black">
                      {order.paymentMethod === "cod"
                        ? "Cash on Delivery"
                        : "Online Payment"}
                    </p>
                    <p className="mt-1 text-zinc-500">
                      {order.paymentMethod === "cod"
                        ? "Pay when you receive your order"
                        : "Payment will be processed online"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center lg:justify-start">
                <Link
                  href="/collections/all"
                  className="inline-flex items-center justify-center gap-2 bg-primary text-white px-6 py-2.5 text-xs font-bold tracking-wider uppercase hover:bg-primary/90 transition-all duration-300"
                >
                  Continue Shopping
                  <ArrowRight size={14} />
                </Link>
                {order.userId && (
                  <button
                    onClick={() => router.push("/orders")}
                    className="bg-white text-primary border border-primary px-6 py-2.5 text-xs font-bold tracking-wider uppercase hover:bg-primary/5 transition-all duration-300"
                  >
                    View All Orders
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Recommendations Upsell (visible in one viewport view!) */}
            {suggestions.length > 0 && (
              <div className="lg:col-span-5 border border-zinc-200 rounded-2xl p-4 bg-zinc-50/10">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-400 mb-4 pb-2 border-b border-zinc-100 text-center lg:text-left">
                  You Might Also Like
                </h2>
                <div className="flex lg:grid lg:grid-cols-2 overflow-x-auto lg:overflow-x-visible gap-3 pb-3 lg:pb-0 no-scrollbar snap-x snap-mandatory -mx-1 lg:mx-0">
                  {suggestions.map((prod) => (
                    <div key={prod.variantId} className="w-36.25 sm:w-42.5 lg:w-auto shrink-0 snap-start">
                      <ProductCard
                        id={prod.slug}
                        variantId={String(prod.variantId)}
                        name={prod.name}
                        price={prod.price}
                        image={prod.image || ""}
                        hoverImage={prod.hoverImage}
                        soldOut={prod.soldOut}
                        sizes={prod.sizes}
                        sizeStock={prod.sizeStock}
                        discountedPrice={prod.discountedPrice}
                        discountValue={prod.discountValue}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
