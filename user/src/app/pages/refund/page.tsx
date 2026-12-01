import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RefundClient from "@/components/common/RefundClient";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Refund Policy | Orouwan Home Decor',
  description: 'Understand Orouwan refund process, timelines, and eligibility criteria for home decor products and bedsheets.',
  canonicalPath: '/pages/refund',
  type: 'website',
});

export default function RefundPage() {
  return (
    <>
      <Header forceSolid />
      <RefundClient />
      <Footer />
    </>
  );
}
