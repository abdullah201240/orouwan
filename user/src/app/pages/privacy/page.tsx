import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PrivacyClient from "@/components/common/PrivacyClient";

export const metadata = generatePageMetadata({
  title: 'Privacy Policy | Orouwan Home Decor',
  description: 'Learn how Orouwan collects, uses, and protects your personal information when shopping for home decor products and bedsheets.',
  canonicalPath: '/pages/privacy',
  type: 'website',
});

export default function PrivacyPage() {
  return (
    <>
      <Header forceSolid />
      <PrivacyClient />
      <Footer />
    </>
  );
}
