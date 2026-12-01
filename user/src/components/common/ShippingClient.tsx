"use client";

import { useState, useEffect } from "react";
import { Truck, Clock, MapPin } from "lucide-react";
import { getShippingSettings, ShippingSettings } from "@/services/shipping-settings.service";
import Price from "@/components/common/Price";

export default function ShippingClient({ initialData = null }: { initialData: ShippingSettings | null }) {
  const [settings, setSettings] = useState<ShippingSettings | null>(initialData);
  const [loading, setLoading] = useState(!initialData);

  useEffect(() => {
    async function fetchSettings() {
      if (initialData) return;
      try {
        const response = await getShippingSettings();
        if (response.data) {
          setSettings(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch shipping settings:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, [initialData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#6B9E8B] border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  const freeShippingThreshold = settings?.freeShippingThreshold ?? 3000;
  const dhakaRate = settings?.dhakaRate ?? 80;
  const subDhakaRate = settings?.subDhakaRate ?? 100;
  const outsideDhakaRate = settings?.outsideDhakaRate ?? 130;
  const isFreeShippingEnabled = settings?.isFreeShippingEnabled ?? true;

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8 tracking-tight">
            Shipping Information
          </h1>

          <div className="space-y-8">
            {/* Delivery Timeline */}
            <section className="bg-gray-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Clock size={20} className="text-[#6B9E8B]" />
                Delivery Timeline
              </h2>
              <div className="space-y-3 text-sm text-gray-700">
                <p>
                  <strong>Dhaka City:</strong> 1-2 business days
                </p>
                <p>
                  <strong>Outside Dhaka:</strong> 3-5 business days
                </p>
                <p>
                  <strong>Processing Time:</strong> Orders are processed within 24 hours
                </p>
              </div>
            </section>

            {/* Shipping Rates */}
            <section>
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Truck size={20} className="text-[#6B9E8B]" />
                Shipping Rates
              </h2>
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span><strong>Dhaka:</strong></span>
                  <span className="font-semibold"><Price amount={dhakaRate} /></span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span><strong>Sub Dhaka:</strong></span>
                  <span className="font-semibold"><Price amount={subDhakaRate} /></span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span><strong>Outside Dhaka:</strong></span>
                  <span className="font-semibold"><Price amount={outsideDhakaRate} /></span>
                </div>
                {isFreeShippingEnabled && (
                  <div className="bg-[#f0f5f2] p-4 rounded-lg mt-4">
                    <div className="text-[#6B9E8B] font-semibold flex items-center gap-1">
                      <span>✓ Free Shipping on orders over</span>
                      <Price amount={freeShippingThreshold} />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Coverage Area */}
            <section>
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <MapPin size={20} className="text-[#6B9E8B]" />
                Coverage Area
              </h2>
              <div className="space-y-3 text-sm text-gray-700">
                <p>
                  We deliver across Bangladesh through our trusted courier partners.
                </p>
                <p>
                  All major cities and districts are covered including Dhaka, Chittagong, Sylhet, Rajshahi, Khulna, and more.
                </p>
              </div>
            </section>

            {/* Order Tracking */}
            <section className="bg-gray-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-4">Order Tracking</h2>
              <p className="text-sm text-gray-700 mb-4">
                Once your order is dispatched, you&apos;ll receive a tracking number via email and SMS. You can use this tracking number to monitor your delivery status in real-time.
              </p>
              <p className="text-sm text-gray-700">
                Need help tracking your order?{" "}
                <a
                  href="/contact"
                  className="text-[#6B9E8B] hover:underline font-semibold"
                >
                  Contact us
                </a>
              </p>
            </section>

            {/* Important Notes */}
            <section>
              <h2 className="text-lg font-bold mb-4">Important Notes</h2>
              <ul className="space-y-2 text-sm text-gray-700 list-disc pl-5">
                <li>Delivery times may vary during peak seasons and sales events</li>
                <li>Please ensure someone is available to receive the package</li>
                <li>Cash on Delivery is available for all orders</li>
                <li>You&apos;ll receive a confirmation call before delivery</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
