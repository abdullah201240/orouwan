import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ShippingClient from "@/components/common/ShippingClient";
import { generatePageMetadata } from "@/lib/seo-metadata";
import { getShippingSettings, ShippingSettings } from "@/services/shipping-settings.service";

export const metadata = generatePageMetadata({
  title: 'Shipping Policy | Orouwan',
  description: 'Learn about Orouwan shipping options, delivery times, and shipping rates across Bangladesh.',
  canonicalPath: '/pages/shipping',
  type: 'website',
});

export default async function ShippingPage() {
  let initialSettings: ShippingSettings | null = null;
  try {
    const response = await getShippingSettings();
    initialSettings = response.data || null;
  } catch (error) {
    console.warn("[Shipping Page] Failed to fetch initial shipping settings:", error);
  }

  return (
    <>
      <Header forceSolid />
      <ShippingClient initialData={initialSettings} />
      <Footer />
    </>
  );
}
