"use client";

export default function TermsClient() {

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm text-zinc-500 mb-8">
            Last updated: January 2024
          </p>

          <div className="space-y-8 text-sm text-zinc-700">
            <section>
              <h2 className="text-lg font-bold mb-3">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing and using the Orouwan website, you
                accept and agree to be bound by these Terms of Service. If you
                do not agree to these terms, please do not use our website.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">2. Use of Website</h2>
              <p className="mb-3">
                You agree to use this website only for lawful purposes. You
                must not:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Use the site in any way that violates applicable laws</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>
                  Use automated systems to access the website without
                  permission
                </li>
                <li>Interfere with the proper working of the website</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                3. Product Information
              </h2>
              <p>
                We strive to provide accurate product descriptions, images,
                and pricing. However, we do not guarantee that all information
                is error-free. We reserve the right to correct any errors and
                update information without prior notice.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                4. Orders and Payment
              </h2>
              <p className="mb-3">By placing an order, you agree that:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>You are at least 18 years old</li>
                <li>You will provide accurate and complete information</li>
                <li>You authorize us to charge your payment method</li>
                <li>All sales are subject to our return policy</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                5. Shipping and Delivery
              </h2>
              <p>
                Delivery times are estimates and not guaranteed. We are not
                responsible for delays caused by shipping carriers or
                circumstances beyond our control.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                6. Returns and Refunds
              </h2>
              <p>
                Returns are accepted within 7 days of delivery in original
                condition. Refunds are processed within 5-7 business days
                after we receive the returned item.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                7. Intellectual Property
              </h2>
              <p>
                All content on this website, including text, images, logos,
                and designs, is the property of Orouwan and is
                protected by intellectual property laws.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                8. Limitation of Liability
              </h2>
              <p>
                Orouwan shall not be liable for any indirect,
                incidental, or consequential damages arising from the use of
                our website or products.
              </p>
            </section>

            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-3">Questions?</h2>
              <p>
                If you have any questions about these Terms, please{" "}
                <a
                  href="/contact"
                  className="text-black underline font-semibold"
                >
                  contact us
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
