import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SizeGuideClient from "@/components/common/SizeGuideClient";
import { generatePageMetadata } from "@/lib/seo-metadata";
import { getSizeCharts, SizeChart } from "@/services/sizes.service";

export const metadata = generatePageMetadata({
  title: 'Size Guide | Orouwan',
  description: 'Find your perfect fit with Orouwan comprehensive size guide for t-shirts, shirts, and bottoms.',
  canonicalPath: '/pages/size-guide',
  type: 'website',
});

export default async function SizeGuidePage() {
  let initialSizeCharts: SizeChart[] = [];
  try {
    const response = await getSizeCharts();
    initialSizeCharts = response.data || [];
  } catch (error) {
    console.warn("[Size Guide Page] Failed to fetch initial size charts:", error);
  }

  return (
    <>
      <Header forceSolid />
      <SizeGuideClient initialData={initialSizeCharts} />
      <Footer />
    </>
  );
}
