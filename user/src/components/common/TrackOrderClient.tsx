"use client";

import { useState, useLayoutEffect } from "react";
import { Search, Package } from "lucide-react";

export default function TrackOrderClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [orderInfo, setOrderInfo] = useState<{
    orderId: string;
    status: string;
    estimatedDelivery: string;
    history: Array<{ date: string; status: string; completed: boolean }>;
  } | null>(null);

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    // This would normally call an API to fetch order status
    // For now, we'll show a placeholder
    setOrderInfo({
      orderId: trackingNumber,
      status: "In Transit",
      estimatedDelivery: "2-3 business days",
      history: [
        { date: "2024-01-15", status: "Order Placed", completed: true },
        { date: "2024-01-16", status: "Processing", completed: true },
        { date: "2024-01-17", status: "Shipped", completed: true },
        { date: "2024-01-18", status: "In Transit", completed: false },
        { date: "Pending", status: "Delivered", completed: false },
      ],
    });
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Track Your Order
          </h1>
          <p className="text-zinc-600 mb-8">
            Enter your order ID or tracking number to see the current status
            of your delivery.
          </p>

          {/* Tracking Form */}
          <form onSubmit={handleTrack} className="mb-12">
            <div className="flex gap-2">
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Enter Order ID (e.g., WR-1234567890-ABC123)"
                className="flex-1 px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors"
                required
              />
              <button
                type="submit"
                className="bg-primary text-white px-8 py-3.5 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors flex items-center gap-2"
              >
                <Search size={16} />
                Track
              </button>
            </div>
          </form>

          {/* Order Status */}
          {orderInfo && (
            <div className="space-y-6">
              {/* Status Header */}
              <div className="bg-zinc-50 p-6 rounded-lg">
                <div className="flex items-center gap-3 mb-4">
                  <Package size={24} className="text-black" />
                  <div>
                    <h2 className="text-lg font-bold">
                      Order {orderInfo.orderId}
                    </h2>
                    <p className="text-sm text-zinc-600">
                      Status:{" "}
                      <span className="font-semibold text-black">
                        {orderInfo.status}
                      </span>
                    </p>
                  </div>
                </div>
                <p className="text-sm text-zinc-700">
                  Estimated Delivery:{" "}
                  <strong>{orderInfo.estimatedDelivery}</strong>
                </p>
              </div>

              {/* Timeline */}
              <div>
                <h3 className="text-lg font-bold mb-6">Delivery Timeline</h3>
                <div className="space-y-0">
                  {orderInfo.history.map((step, index: number) => (
                    <div key={`history-${step.status}-${index}`} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-4 h-4 rounded-full ${step.completed ? "bg-primary" : "bg-zinc-300"}`}
                        />
                        {index < orderInfo.history.length - 1 && (
                          <div
                            className={`w-0.5 h-12 ${step.completed ? "bg-primary" : "bg-zinc-300"}`}
                          />
                        )}
                      </div>
                      <div className="flex-1 pb-8">
                        <p
                          className={`font-semibold ${step.completed ? "text-black" : "text-zinc-400"}`}
                        >
                          {step.status}
                        </p>
                        <p className="text-sm text-zinc-500">{step.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Need Help */}
              <div className="bg-zinc-50 p-6 rounded-lg">
                <h3 className="text-lg font-bold mb-3">Need Help?</h3>
                <p className="text-sm text-zinc-700 mb-4">
                  If you have any questions about your order, please
                  don&apos;t hesitate to contact us.
                </p>
                <a
                  href="/contact"
                  className="inline-block bg-black text-white px-6 py-2.5 text-sm font-bold tracking-wider uppercase hover:bg-zinc-800 transition-colors"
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
