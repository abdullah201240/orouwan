import { Suspense } from "react";
import { generatePageMetadata } from "@/lib/seo-metadata";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SearchClient from "@/components/common/SearchClient";
import { getNavigation } from "@/services/categories.service";
import { getDiscounts } from "@/services/discounts.service";

export const metadata = generatePageMetadata({
  title: 'Search Results | Orouwan',
  description: 'Search Orouwan collection for premium home decor, luxury bedding, and handblock printed bedsheets.',
  canonicalPath: '/search',
  robots: { index: false, follow: false }, // Don't index search results
});

export default async function SearchPage() {
  const [navigation, discounts] = await Promise.all([
    getNavigation().catch(() => []),
    getDiscounts({ isActive: true }).catch(() => []),
  ]);

  return (
    <>
      <Header forceSolid initialNavigation={navigation} />
      <div className="min-h-screen bg-white pt-15">
        <div className="w-full py-8 md:py-12">
          <Suspense
            fallback={
              <div className="text-center py-16">
                <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
              </div>
            }
          >
            <SearchClient initialDiscounts={discounts} />
          </Suspense>
        </div>
      </div>
      <Footer initialNavigation={navigation} />
    </>
  );
}
