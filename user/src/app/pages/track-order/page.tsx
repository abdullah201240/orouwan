import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import TrackOrderClient from "@/components/common/TrackOrderClient";
import { generatePageMetadata } from "@/lib/seo-metadata";

export const metadata = generatePageMetadata({
  title: 'Track Your Order | Orouwan',
  description: 'Track your Orouwan order status and delivery updates in real-time.',
  canonicalPath: '/pages/track-order',
  type: 'website',
});

export default function TrackOrderPage() {
  return (
    <>
      <Header forceSolid />
      <TrackOrderClient />
      <Footer />
    </>
  );
}
