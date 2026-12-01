import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ReturnsClient from "@/components/common/ReturnsClient";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Returns Policy | Orouwan',
  description: 'Learn about Orouwan return policy, eligibility, and how to return products.',
  canonicalPath: '/pages/returns',
  type: 'website',
});

export default function ReturnsPage() {
  return (
    <>
      <Header forceSolid />
      <ReturnsClient />
      <Footer />
    </>
  );
}
