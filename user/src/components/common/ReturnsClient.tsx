"use client";

import { RefreshCw, AlertCircle, CheckCircle } from "lucide-react";

export default function ReturnsClient() {

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8 tracking-tight">
            Returns & Exchanges
          </h1>

          <div className="space-y-8">
            {/* Return Policy */}
            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <RefreshCw size={20} />
                7-Day Return Policy
              </h2>
              <div className="space-y-3 text-sm text-zinc-700">
                <p>
                  We offer a hassle-free 7-day return policy from the date of
                  delivery.
                </p>
                <p>
                  If you&apos;re not completely satisfied with your purchase,
                  you can return it for a full refund or exchange.
                </p>
              </div>
            </section>

            {/* Eligibility */}
            <section>
              <h2 className="text-lg font-bold mb-4">Eligibility Criteria</h2>
              <div className="space-y-3 text-sm text-zinc-700">
                <div className="flex items-start gap-2">
                  <CheckCircle
                    size={16}
                    className="text-green-600 mt-0.5 shrink-0"
                  />
                  <p>
                    Items must be unused, unwashed, and in original condition
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle
                    size={16}
                    className="text-green-600 mt-0.5 shrink-0"
                  />
                  <p>Original tags must be attached</p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle
                    size={16}
                    className="text-green-600 mt-0.5 shrink-0"
                  />
                  <p>Items must be returned in original packaging</p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle
                    size={16}
                    className="text-green-600 mt-0.5 shrink-0"
                  />
                  <p>Return request must be made within 7 days of delivery</p>
                </div>
              </div>
            </section>

            {/* Non-Returnable Items */}
            <section>
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <AlertCircle size={20} />
                Non-Returnable Items
              </h2>
              <ul className="space-y-2 text-sm text-zinc-700 list-disc pl-5">
                <li>Undergarments and innerwear</li>
                <li>Items marked as &quot;Final Sale&quot;</li>
                <li>Customized or personalized products</li>
                <li>Items damaged by customer misuse</li>
              </ul>
            </section>

            {/* Return Process */}
            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-4">How to Return</h2>
              <ol className="space-y-3 text-sm text-zinc-700 list-decimal pl-5">
                <li>
                  Contact us at{" "}
                  <a
                    href="/contact"
                    className="text-black underline font-semibold"
                  >
                    Contact Us
                  </a>{" "}
                  or call +880 1636-009035
                </li>
                <li>Provide your order number and reason for return</li>
                <li>Our team will arrange a pickup from your address</li>
                <li>
                  Once we receive and inspect the item, we&apos;ll process
                  your refund or exchange
                </li>
                <li>Refunds are processed within 5-7 business days</li>
              </ol>
            </section>

            {/* Exchange Process */}
            <section>
              <h2 className="text-lg font-bold mb-4">Exchanges</h2>
              <p className="text-sm text-zinc-700 mb-3">
                Need a different size or color? We offer free exchanges within
                7 days of delivery.
              </p>
              <p className="text-sm text-zinc-700">
                Simply contact us with your order details and the item
                you&apos;d like to exchange for. We&apos;ll arrange the
                exchange at no additional cost.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-4">Need Help?</h2>
              <p className="text-sm text-zinc-700">
                If you have any questions about returns or exchanges, please{" "}
                <a
                  href="/contact"
                  className="text-black underline font-semibold"
                >
                  contact us
                </a>
                . Our support team is here to help!
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
