import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import TermsClient from "@/components/common/TermsClient";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Terms & Conditions | Orouwan',
  description: 'Read Orouwan terms and conditions for using our website and services.',
  canonicalPath: '/pages/terms',
  type: 'website',
});

export default function TermsPage() {
  return (
    <>
      <Header forceSolid />
      <TermsClient />
      <Footer />
    </>
  );
}
