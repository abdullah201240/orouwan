import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import OrderTrackingClient from "@/components/common/OrderTrackingClient";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Order Tracking | Orouwan',
  description: 'Track your Orouwan order status in real-time. Enter your order number and email to get live updates.',
  canonicalPath: '/order-tracking',
  type: 'website',
});

export default function OrderTrackingPage() {
  return (
    <>
      <Header forceSolid />
      <OrderTrackingClient />
      <Footer />
    </>
  );
}
