import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FAQClient from "@/components/common/FAQClient";

export const metadata = generatePageMetadata({
  title: 'FAQ - Frequently Asked Questions | Orouwan Home Decor',
  description: 'Find answers to common questions about Orouwan home decor products, bedsheets, shipping, returns, and care instructions.',
  canonicalPath: '/pages/faq',
  type: 'website',
});

export default function FAQPage() {
  return (
    <>
      <Header forceSolid />
      <FAQClient />
      <Footer />
    </>
  );
}
