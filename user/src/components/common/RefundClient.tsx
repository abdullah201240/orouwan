"use client";

import Price from "@/components/common/Price";

export default function RefundClient() {

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Refund Policy
          </h1>
          <p className="text-sm text-zinc-500 mb-8">
            Last updated: May 2026
          </p>

          <div className="space-y-8">
            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-3">Refund Eligibility</h2>
              <p className="text-sm text-zinc-700">
                We offer refunds for home decor and bedsheet products under the following conditions:
              </p>
              <ul className="space-y-2 text-sm text-zinc-700 list-disc pl-5 mt-3">
                <li>Product is defective, damaged, or has manufacturing flaws upon arrival</li>
                <li>Wrong item, size, or color was delivered</li>
                <li>Product is returned within 7 days of delivery in original condition</li>
                <li>Item is unused, unwashed, unopened, and has original tags and packaging intact</li>
                <li>Product does not match the description or images on our website</li>
              </ul>
              <p className="text-sm text-zinc-700 mt-3">
                <strong>Important:</strong> For hygiene reasons, opened bedsheet packages, pillow covers, and other personal-use items can only be refunded if they are defective or incorrect. Unopened items in original packaging are eligible for refund.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Refund Process</h2>
              <ol className="space-y-3 text-sm text-zinc-700 list-decimal pl-5">
                <li>
                  Contact us at{" "}
                  <a
                    href="/contact"
                    className="text-black underline font-semibold"
                  >
                    Contact Us
                  </a>{" "}
                  with your order number, photos of the issue (if applicable), and reason for refund
                </li>
                <li>Our team will review your request within 24-48 hours</li>
                <li>
                  If approved, we will arrange pickup of the returned item from your address
                </li>
                <li>
                  Once we receive and inspect the item, we will confirm the refund approval
                </li>
                <li>Refund will be issued to your original payment method or via bank transfer/bKash for COD orders</li>
                <li>You will receive a confirmation email once the refund is processed</li>
              </ol>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Refund Timeline</h2>
              <div className="space-y-3 text-sm text-zinc-700">
                <p>
                  <strong>Request Review:</strong> 24-48 hours after you submit your refund request
                </p>
                <p>
                  <strong>Pickup Arrangement:</strong> 1-2 business days after approval (within Dhaka), 2-4 business days (outside Dhaka)
                </p>
                <p>
                  <strong>Inspection & Processing:</strong> 3-5 business days after we receive the returned item
                </p>
                <p>
                  <strong>Bank/bKash Processing:</strong> Additional 2-5 business days for the amount to reflect in your account (varies by payment method)
                </p>
                <p>
                  <strong>Cash on Delivery Orders:</strong> Refund will be processed via bank transfer, bKash, or Nagad. Please provide your account details for smooth processing.
                </p>
                <p>
                  <strong>Online Payments (bKash/Nagad/Cards):</strong> Refund will be credited back to the original payment method
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Non-Refundable Items</h2>
              <p className="text-sm text-zinc-700 mb-3">
                The following items are not eligible for refund:
              </p>
              <ul className="space-y-2 text-sm text-zinc-700 list-disc pl-5">
                <li>Items returned after 7 days of delivery</li>
                <li>Items that are used, worn, washed, or damaged by customer</li>
                <li>Items without original tags, labels, or packaging</li>
                <li>Opened bedsheet packages, pillow covers, or personal-use items (unless defective)</li>
                <li>Customized or personalized home decor products</li>
                <li>Items marked as &quot;Final Sale&quot; or &quot;Clearance&quot;</li>
                <li>Products damaged due to improper care or normal wear and tear</li>
                <li>Items with stains, odors, or signs of use</li>
              </ul>
            </section>

            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-3">Exchange Option</h2>
              <p className="text-sm text-zinc-700 mb-3">
                Prefer a different size, color, or design? We offer free exchanges
                within 7 days of delivery for home decor products. Contact us with your order details
                and the item you&apos;d like to exchange for.
              </p>
              <p className="text-sm text-zinc-700 mb-3">
                <strong>Exchange Conditions:</strong> Item must be unused, unopened, and in original packaging with tags attached. We&apos;ll arrange pickup and delivery of the replacement item at no extra cost.
              </p>
              <a
                href="/contact"
                className="inline-block bg-black text-white px-6 py-2.5 text-sm font-bold tracking-wider uppercase hover:bg-zinc-800 transition-colors"
              >
                Request Exchange
              </a>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Shipping Costs for Returns</h2>
              <div className="space-y-3">
                <p className="text-sm text-zinc-700">
                  <strong>Defective/Wrong/Damaged Items:</strong> We cover all shipping costs for returns and exchanges. Our courier partner will pick up the item from your address at no charge.
                </p>
                <div className="text-sm text-zinc-700 flex flex-wrap items-center gap-x-1">
                  <strong>Change of Mind:</strong>
                  <span>Customer is responsible for return shipping costs (</span>
                  <Price amount={120} />
                  <span>for Dhaka,</span>
                  <Price amount="180-250" />
                  <span>outside Dhaka) unless the item is defective. We&apos;ll arrange the pickup, and the shipping cost will be deducted from your refund amount.</span>
                </div>
                <p className="text-sm text-zinc-700">
                  <strong>Exchange Shipping:</strong> Free shipping for both pickup and delivery when exchanging items.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Partial Refunds</h2>
              <p className="text-sm text-zinc-700 mb-3">
                In some cases, partial refunds may be granted:
              </p>
              <ul className="space-y-2 text-sm text-zinc-700 list-disc pl-5">
                <li>Only part of your order was defective or incorrect</li>
                <li>Item is returned with minor packaging damage but still in sellable condition</li>
                <li>Shipping costs deducted for change-of-mind returns</li>
              </ul>
              <p className="text-sm text-zinc-700 mt-3">
                We will always communicate with you before processing a partial refund and explain the reasoning.
              </p>
            </section>

            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-3">Need Help?</h2>
              <p className="text-sm text-zinc-700">
                If you have any questions about our refund policy, please{" "}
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
