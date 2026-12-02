import { Suspense } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HeroBanner from "@/components/home/HeroBanner";
import CollectionLinks from "@/components/home/CollectionLinks";
import NewArrivalsSkeleton from "@/components/home/NewArrivalsSkeleton";

const NewArrivals = dynamic(() => import("@/components/home/NewArrivals"), {
  loading: () => <NewArrivalsSkeleton />,
  ssr: true,
});
const DiscountImages = dynamic(() => import("@/components/home/DiscountImages"), {
  ssr: true,
});

import { getHomepageData } from "@/services/homepage.service";
import { getNavigation } from "@/services/categories.service";
import { getDiscounts } from "@/services/discounts.service";
import type { Discount } from "@/types";
import { generateHomeMetadata } from "@/lib/seo-metadata";
import { generateItemListSchema } from "@/lib/seo-schema";

// WORLD-CLASS OPTIMIZATION: ISR + Streaming Shell
export const revalidate = 60; // Revalidate every 60 seconds (was 3600)
export const dynamicParams = true; // Allow on-demand revalidation

// SEO Metadata
export const metadata = generateHomeMetadata();

export default async function Home() {
  // Fetch navigation early for the Header
  const navigationData = await getNavigation().catch(() => []);

  return (
    <>
      <Header forceSolid={false} initialNavigation={navigationData} />
      <main>
        <Suspense fallback={<div className="h-screen bg-zinc-950 animate-pulse" />}>
          <HomeContent />
        </Suspense>
      </main>
      <Footer initialNavigation={navigationData} />
    </>
  );
}

async function HomeContent() {
  const [homepageData, activeDiscounts] = await Promise.all([
    getHomepageData().catch(() => null),
    getDiscounts({ isActive: true }).catch(() => []),
  ]);
  
  // Generate ItemList schema for new arrivals
  const newArrivalsProducts = homepageData?.newArrivals || [];
  const itemListSchema = newArrivalsProducts.length > 0 ? generateItemListSchema({
    name: 'New Arrivals',
    description: 'Check out our latest products and new arrivals',
    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://orouwan.com'}/collections/new-arrivals`,
    numberOfItems: newArrivalsProducts.length,
    items: newArrivalsProducts.slice(0, 10).map((product: any, index: number) => {
      // Get first variant for display
      const firstVariant = product.variants?.[0];
      const firstImage = firstVariant?.images?.[0]?.imageUrl;
      const totalStock = firstVariant?.inventory?.reduce((sum: number, inv: any) => sum + inv.stock, 0) || 0;
      
      return {
        position: index + 1,
        name: product.name,
        url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://orouwan.com'}/products/${product.slug}`,
        image: firstImage,
        images: firstVariant?.images?.map((img: any) => img.imageUrl).filter(Boolean) || [],
        price: product.price,
        currency: 'BDT',
        availability: totalStock > 0 ? 'InStock' : 'OutOfStock',
        sku: String(firstVariant?.id || product.id),
        brand: 'Orouwan',
        category: product.category?.name,
        color: firstVariant?.color?.name,
        size: firstVariant?.inventory?.[0]?.size,
      };
    }),
  }) : null;
  
  return (
    <>
      <HeroBanner data={homepageData?.hero} />
      <CollectionLinks categories={homepageData?.featuredCategories || []} />
      <DiscountImages discounts={activeDiscounts as Discount[]} />
      <NewArrivals 
        products={newArrivalsProducts} 
        discounts={activeDiscounts as Discount[]}
      />
      
      {/* JSON-LD Schema for New Arrivals */}
      {itemListSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(itemListSchema),
          }}
        />
      )}
    </>
  );
}
