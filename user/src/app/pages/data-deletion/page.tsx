import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const metadata = generatePageMetadata({
  title: "Data Deletion Instructions | Orouwan",
  description: "Guidelines and instructions on how to request the deletion of your account and personal data from Orouwan.",
  canonicalPath: "/pages/data-deletion",
  type: "website",
});

export default function DataDeletionPage() {
  return (
    <>
      <Header forceSolid />
      
      <div className="min-h-screen bg-white pt-15">
        <div className="w-full px-4 md:px-8 py-8 md:py-12">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
              Data Deletion Instructions
            </h1>
            <p className="text-sm text-zinc-500 mb-8">
              Last updated: May 2026
            </p>

            <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
              <section>
                <p className="mb-4">
                  At Orouwan, we respect your privacy and give you full control over your personal data. 
                  In compliance with Facebook Platform Terms and applicable data protection regulations, 
                  we provide this page to guide you on how to delete your account data associated with Orouwan.
                </p>
              </section>

              <section>
                <h2 className="text-lg font-bold mb-3 text-black">
                  How to Remove Orouwan App from Facebook
                </h2>
                <p className="mb-3">
                  If you signed up or logged in to Orouwan using Facebook, you can remove our access to your information at any time by following these steps:
                </p>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>Go to your Facebook Profile&apos;s <strong>Settings & Privacy</strong> &gt; <strong>Settings</strong>.</li>
                  <li>In the left-hand menu, scroll down and click on <strong>Apps and Websites</strong>.</li>
                  <li>Find and select <strong>Orouwan</strong> from the list.</li>
                  <li>Click the <strong>Remove</strong> button.</li>
                  <li>Confirm by clicking <strong>Remove</strong> again in the pop-up modal.</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-bold mb-3 text-black">
                  How to Request Complete Data Deletion
                </h2>
                <p className="mb-3">
                  Removing the app from Facebook stops future data collection, but does not automatically delete your history from our databases. 
                  To request complete deletion of your Orouwan account, order history, addresses, and any personal information, you can request manual deletion:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Email Request:</strong> Send an email to <a href="mailto:support@orouwan.com" className="text-primary underline font-semibold">support@orouwan.com</a> or <a href="mailto:codemindasg@gmail.com" className="text-primary underline font-semibold">codemindasg@gmail.com</a>.
                  </li>
                  <li>
                    <strong>Subject Line:</strong> Use the subject line <strong>&quot;Data Deletion Request&quot;</strong>.
                  </li>
                  <li>
                    <strong>Details Required:</strong> Please provide the name and email address associated with the account you want to delete.
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold mb-3 text-black">
                  What Happens After Data Deletion?
                </h2>
                <p className="mb-3">
                  Once your request is received, our support team will process it within <strong>3-5 business days</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Your user account and profile will be permanently deleted.</li>
                  <li>Your saved shipping addresses will be purged.</li>
                  <li>Your email address will be removed from our newsletters and marketing lists.</li>
                  <li>
                    <em>Note: Transactional records of past orders may be retained in encrypted archives for accounting, tax, and legal audit compliance as required by local laws.</em>
                  </li>
                </ul>
              </section>

              <section className="pt-4 border-t border-zinc-100">
                <p>
                  If you have any questions about these instructions or our privacy practices, please contact our support team at <a href="mailto:support@orouwan.com" className="text-primary underline font-semibold">support@orouwan.com</a>.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
