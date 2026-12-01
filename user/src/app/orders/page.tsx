import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import OrdersClient from "@/components/common/OrdersClient";

export const metadata = generatePageMetadata({
  title: 'My Orders | Orouwan',
  description: 'View and track all your Orouwan orders, delivery status, and order history.',
  canonicalPath: '/orders',
  robots: { index: false, follow: false }, // Don't index orders page
});

export default function OrdersPage() {
  return (
    <>
      <Header forceSolid />
      <OrdersClient />
      <Footer />
    </>
  );
}
