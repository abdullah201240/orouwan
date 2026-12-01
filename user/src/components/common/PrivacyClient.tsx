"use client";

export default function PrivacyClient() {

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-500 mb-8">
            Last updated: May 2026
          </p>

          <div className="space-y-8 text-sm text-zinc-700">
            <section>
              <h2 className="text-lg font-bold mb-3">
                1. Information We Collect
              </h2>
              <p className="mb-3">
                We collect information you provide directly to us when shopping for home decor products, including:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Name and contact information (email, phone number)</li>
                <li>Shipping and billing address for bedsheet and home decor deliveries</li>
                <li>
                  Payment information (processed securely through payment providers including bKash, Nagad, and card processors)
                </li>
                <li>Order history, product preferences, and size selections</li>
                <li>Account credentials if you create an account</li>
                <li>Customer service communications and inquiries</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                2. How We Use Your Information
              </h2>
              <p className="mb-3">We use the information we collect to:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Process and fulfill your home decor and bedsheet orders</li>
                <li>Arrange delivery through our courier partners across Bangladesh</li>
                <li>Communicate with you about your orders, tracking, and account</li>
                <li>Process payments securely via COD, bKash, Nagad, or card payments</li>
                <li>Send promotional emails about new collections and offers (with your consent)</li>
                <li>Provide personalized product recommendations based on your preferences</li>
                <li>Improve our product catalog, website experience, and customer service</li>
                <li>Handle returns, exchanges, and customer support requests</li>
                <li>Prevent fraud and enhance platform security</li>
                <li>Comply with legal obligations and regulations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">
                3. Information Sharing
              </h2>
              <p>
                We do not sell or rent your personal information to third parties. We may share your information with:
              </p>
              <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>Payment processors (bKash, Nagad, card payment gateways) to complete transactions securely</li>
                <li>Shipping and courier partners to deliver your home decor orders across Bangladesh</li>
                <li>Service providers who assist in website operations, analytics, and customer support</li>
                <li>Cloud hosting providers (ImageKit) for secure product image storage and delivery</li>
                <li>Law enforcement or regulatory authorities when required by law</li>
              </ul>
              <p className="mt-3">
                All third-party service providers are bound by confidentiality agreements and are only permitted to use your information for the specific services they provide to us.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">4. Data Security</h2>
              <p className="mb-3">
                We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction, including:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>SSL/TLS encryption for all data transmitted between your browser and our servers</li>
                <li>Secure payment processing through PCI-DSS compliant payment gateways</li>
                <li>Regular security audits and vulnerability assessments</li>
                <li>Access controls limiting employee access to personal data on a need-to-know basis</li>
                <li>Encrypted storage of sensitive information in our databases</li>
                <li>Secure cloud infrastructure with regular backups</li>
              </ul>
              <p className="mt-3">
                While we strive to protect your personal information, no method of transmission over the Internet or electronic storage is 100% secure. We continuously update our security practices to maintain the highest level of data protection.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">5. Cookies and Tracking</h2>
              <p className="mb-3">
                Our website uses cookies and similar tracking technologies to enhance your shopping experience:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Essential Cookies:</strong> Required for website functionality (cart, checkout, authentication)</li>
                <li><strong>Analytics Cookies:</strong> Help us understand how visitors interact with our website</li>
                <li><strong>Preference Cookies:</strong> Remember your settings and preferences</li>
                <li><strong>Marketing Cookies:</strong> Used to deliver relevant advertisements (only with your consent)</li>
              </ul>
              <p className="mt-3">
                You can control cookie preferences through your browser settings or our cookie consent banner. Disabling certain cookies may affect website functionality.
              </p>

              <h3 className="text-base font-bold mt-6 mb-3">Cookie Details</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-zinc-200">
                  <thead>
                    <tr className="bg-zinc-50">
                      <th className="border border-zinc-200 px-3 py-2 text-left font-semibold">Cookie Name</th>
                      <th className="border border-zinc-200 px-3 py-2 text-left font-semibold">Category</th>
                      <th className="border border-zinc-200 px-3 py-2 text-left font-semibold">Purpose</th>
                      <th className="border border-zinc-200 px-3 py-2 text-left font-semibold">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-zinc-200 px-3 py-2 font-mono">better-auth.session_token</td>
                      <td className="border border-zinc-200 px-3 py-2">Essential</td>
                      <td className="border border-zinc-200 px-3 py-2">User authentication and session management</td>
                      <td className="border border-zinc-200 px-3 py-2">7 days</td>
                    </tr>
                    <tr className="bg-zinc-50">
                      <td className="border border-zinc-200 px-3 py-2 font-mono">orouwan_consent</td>
                      <td className="border border-zinc-200 px-3 py-2">Essential</td>
                      <td className="border border-zinc-200 px-3 py-2">Stores your cookie consent preferences</td>
                      <td className="border border-zinc-200 px-3 py-2">365 days</td>
                    </tr>
                    <tr>
                      <td className="border border-zinc-200 px-3 py-2 font-mono">cart_session_id</td>
                      <td className="border border-zinc-200 px-3 py-2">Essential</td>
                      <td className="border border-zinc-200 px-3 py-2">Shopping cart persistence</td>
                      <td className="border border-zinc-200 px-3 py-2">Session</td>
                    </tr>
                    <tr className="bg-zinc-50">
                      <td className="border border-zinc-200 px-3 py-2 font-mono">_ga, _gid, _gat</td>
                      <td className="border border-zinc-200 px-3 py-2">Analytics</td>
                      <td className="border border-zinc-200 px-3 py-2">Google Analytics 4 - tracks visitor behavior and site usage</td>
                      <td className="border border-zinc-200 px-3 py-2">2 years / 24 hours / 1 minute</td>
                    </tr>
                    <tr>
                      <td className="border border-zinc-200 px-3 py-2 font-mono">_gcl_au</td>
                      <td className="border border-zinc-200 px-3 py-2">Analytics</td>
                      <td className="border border-zinc-200 px-3 py-2">Google Ads conversion linker</td>
                      <td className="border border-zinc-200 px-3 py-2">90 days</td>
                    </tr>
                    <tr className="bg-zinc-50">
                      <td className="border border-zinc-200 px-3 py-2 font-mono">_fbp</td>
                      <td className="border border-zinc-200 px-3 py-2">Marketing</td>
                      <td className="border border-zinc-200 px-3 py-2">Facebook Pixel - delivers and measures ad performance</td>
                      <td className="border border-zinc-200 px-3 py-2">90 days</td>
                    </tr>
                    <tr>
                      <td className="border border-zinc-200 px-3 py-2 font-mono">vercel_taste</td>
                      <td className="border border-zinc-200 px-3 py-2">Analytics</td>
                      <td className="border border-zinc-200 px-3 py-2">Vercel Analytics - performance monitoring</td>
                      <td className="border border-zinc-200 px-3 py-2">Session</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-xs text-zinc-600">
                <strong>Note:</strong> Third-party services (Google Analytics, Vercel Analytics) may set additional cookies. 
                You can manage your consent preferences at any time using the cookie banner on our website.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">6. Data Retention</h2>
              <p className="mb-3">
                We retain your personal information for as long as necessary to:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Fulfill orders and provide customer support</li>
                <li>Comply with legal and tax obligations (typically 5-7 years for transaction records)</li>
                <li>Resolve disputes and enforce our terms and conditions</li>
                <li>Maintain active accounts and order histories</li>
              </ul>
              <p className="mt-3">
                You can request deletion of your data at any time, subject to legal retention requirements. Anonymized data may be retained for analytics purposes.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">7. Your Rights</h2>
              <p className="mb-3">You have the right to:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Access your personal data and request a copy</li>
                <li>Correct inaccurate or incomplete data</li>
                <li>Request deletion of your data (subject to legal obligations)</li>
                <li>Opt-out of marketing communications at any time</li>
                <li>Restrict or object to certain processing activities</li>
                <li>Request data portability in a machine-readable format</li>
                <li>Withdraw consent for data processing where applicable</li>
                <li>Lodge a complaint with relevant data protection authorities</li>
              </ul>
              <p className="mt-3">
                To exercise any of these rights, please <a href="/contact" className="text-black underline font-semibold">contact us</a>. We will respond to your request within 30 days.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">8. Third-Party Links</h2>
              <p>
                Our website may contain links to third-party websites (social media, payment providers, etc.). We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">9. Children&apos;s Privacy</h2>
              <p>
                Our website is not intended for children under 16 years of age. We do not knowingly collect personal information from children. If you believe we have inadvertently collected such information, please contact us immediately so we can delete it.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">10. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. We will notify you of significant changes by posting a notice on our website or contacting you directly. We encourage you to review this policy periodically.
              </p>
            </section>

            <section className="bg-zinc-50 p-6 rounded-lg">
              <h2 className="text-lg font-bold mb-3">Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy, please{" "}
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
