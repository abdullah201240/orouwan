import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CollectionsGrid from "@/components/collections/CollectionsGrid";
import LoadMoreProducts from "@/components/collections/LoadMoreProducts";
import { getCategories } from "@/services/categories.service";
import { getCollectionData } from "@/services/collection-data.service";
import { transformProductsToCardData } from "@/lib/product-transformers";
import { notFound } from "next/navigation";
import type { Category, Discount } from "@/types";
import { generateCollectionMetadata } from "@/lib/seo-metadata";
import { generateItemListSchema, generateBreadcrumbSchema } from "@/lib/seo-schema";
import CollectionViewTracker from "@/components/seo/CollectionViewTracker";
import { cache, Suspense } from "react";

// ISR: Revalidate every 5 minutes (backend Redis also caches 5 min)
export const revalidate = 300;

// Cursor-based pagination configuration - INDUSTRY STANDARD (Shopify/Amazon)
const INITIAL_LOAD = 24;

// Cached category fetch - shared between generateMetadata and page component
const getCachedCategories = cache(() =>
  getCategories({ status: "active", limit: 100 })
);

// Fetch all category slugs for static generation
export async function generateStaticParams() {
  try {
    const response = await getCachedCategories();
    return response.data.map((category) => ({ slug: category.slug }));
  } catch (error) {
    const isOffline = error instanceof Error && (error.message.includes('fetch failed') || (error as any).cause?.code === 'ECONNREFUSED');
    if (!isOffline) {
      console.warn('[Collections Page] Failed to generate static params:', error instanceof Error ? error.message : 'Unknown error');
    }
    return [];
  }
}

// Allow dynamic params for paths not generated at build time
export const dynamicParams = true;

// Generate metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';

  // Handle virtual slugs (all, new-arrivals)
  if (slug === "all") {
    return generateCollectionMetadata(
      'All Collections',
      'Shop all products from Orouwan — premium quality bedding and home decor made in Bangladesh.',
      'all'
    );
  }

  if (slug === "new-arrivals") {
    return generateCollectionMetadata(
      'New Arrivals',
      'Discover the latest arrivals from Orouwan — premium bedding and home decor collections.',
      'new-arrivals'
    );
  }

  // Handle discount slugs
  if (slug.startsWith("discount-")) {
    try {
      // Use BFF to get discount data (single call)
      const bffData = await getCollectionData({ slug, sortBy: "createdAt", sortOrder: "desc", take: 1 });
      const discountId = slug.replace("discount-", "");
      const discount = bffData.discounts.find((d: Discount) => String(d.id) === discountId);
      
      if (discount) {
        const discountTitle = `${discount.name} | Orouwan`;
        const discountDescription = discount.description || `Shop products with ${discount.name} discount at Orouwan.`;
        const ogImageUrl = `${SITE_URL}/og-image.png`;

        return {
          title: discountTitle,
          description: discountDescription,
          openGraph: {
            type: 'website',
            title: discountTitle,
            description: discountDescription,
            url: `${SITE_URL}/collections/${slug}`,
            siteName: 'Orouwan',
            images: [{
              url: ogImageUrl,
              width: 1200,
              height: 630,
              alt: discountTitle,
            }],
          },
          twitter: {
            card: 'summary_large_image' as const,
            title: discountTitle,
            description: discountDescription,
            images: [ogImageUrl],
            creator: '@orouwan',
            site: '@orouwan',
          },
          alternates: {
            canonical: `${SITE_URL}/collections/${slug}`,
          },
        };
      }
    } catch {
      // Discount metadata failed - will fallback to category metadata
    }
    return { title: "Discount Not Found | Orouwan" };
  }

  try {
    const response = await getCachedCategories();
    const category = response.data.find((c) => c.slug === slug);

    if (!category) {
      return { title: "Collection Not Found | Orouwan" };
    }

    return generateCollectionMetadata(
      category.name,
      category.description || `Shop ${category.name} from Orouwan — premium quality bedding and home decor made in Bangladesh.`,
      slug
    );
  } catch {
    return generateCollectionMetadata(
      slug,
      `Shop ${slug} collection from Orouwan`,
      slug
    );
  }
}
// Main page component - Uses BFF endpoint (1 API call instead of 7)
export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // SINGLE BFF CALL: Fetches products, categories, discounts, colors, sizes, fabrics all at once
  let bffData;
  try {
    bffData = await getCollectionData({
      slug,
      sortBy: "createdAt",
      sortOrder: "desc",
      take: INITIAL_LOAD,
      daysAgo: slug === "new-arrivals" ? 90 : undefined,
    });
  } catch {
    notFound();
    return; // TypeScript guard
  }

  const { products, categories: allCategories, discounts: allDiscounts, filterColors, filterSizes, filterFabrics, meta } = bffData;

  // Resolve category for display
  let category: Category | null = null;
  let displayProducts = products;
  let initialCursor = meta.cursor;
  let hasMoreProducts = meta.hasNextPage;

  if (slug === "new-arrivals") {
    category = {
      id: "new-arrivals",
      name: "New Arrivals",
      slug: "new-arrivals",
      description: "Check out our latest products from the last 90 days",
    } as Category;
  } else if (slug.startsWith("discount-")) {
    const discountId = slug.replace("discount-", "");
    const discount = allDiscounts.find((d: Discount) => String(d.id) === discountId);

    if (discount) {
      category = {
        id: discount.id,
        name: discount.name,
        slug: slug,
        description: discount.description || `Products with ${discount.name} discount`,
      } as Category;

      // Filter products based on discount rules if not applyToAll
      if (!discount.applyToAll) {
        const applicableProductIds = discount.products?.map((p: any) => p.id) || [];
        const applicableCategoryIds = discount.categories?.map((c: any) => c.id) || [];

        displayProducts = products.filter((product) => {
          return applicableProductIds.includes(product.id) ||
                 applicableCategoryIds.includes(product.categoryId);
        });
        initialCursor = null;
        hasMoreProducts = false;
      }
    } else {
      notFound();
      return;
    }
  } else if (slug === "all") {
    // Show all products - category stays null, heading shows "All Collections"
  } else {
    const foundCategory = allCategories.find((c) => c.slug === slug);
    if (!foundCategory) {
      notFound();
      return;
    }
    category = foundCategory as Category;
  }

  // Filter discounts relevant to this collection
  const activeDiscounts = allDiscounts;

  // Transform products to card data format
  const cardData = transformProductsToCardData(displayProducts, undefined, activeDiscounts);

  // Calculate total VARIANT count (each color variant = 1 product for display)
  const totalVariantCount = displayProducts.reduce((total, product) => {
    return total + (product.variants?.length || 1);
  }, 0);

  return (
    <>
      <Header forceSolid />

      <main id="main" className="pt-15">
        {/* ── Collection heading ── */}
        <div className="px-4 md:px-8 pt-7 pb-4">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-[-0.02em] text-black">
            {category?.name || "All Collections"}
          </h1>
          {category?.description && (
            <p className="mt-1.5 text-[14px] text-[#888] max-w-2xl leading-relaxed">
              {category.description}
            </p>
          )}
          <p className="mt-2 text-[14px] text-[#888]">
            {totalVariantCount}{" "}
            {totalVariantCount === 1 ? "product" : "products"}
          </p>
        </div>

        {/* ── Grid (client component for filtering/sorting/pagination) ── */}
        <div className="w-full">
          <Suspense fallback={null}>
            <CollectionsGrid
              products={cardData}
              collectionSlug={slug}
              categories={allCategories}
              discounts={activeDiscounts}
              filterColors={filterColors}
              filterSizes={filterSizes}
              filterFabrics={filterFabrics}
            />
          </Suspense>
          
          {/* Load More button with cursor pagination */}
          <LoadMoreProducts
            initialCursor={initialCursor}
            hasMoreInitially={hasMoreProducts}
            categoryId={slug !== "all" ? category?.id : undefined}
            sortBy="createdAt"
            sortOrder="desc"
          />
        </div>
      </main>

      <Footer />

      {/* Collection View Tracker for GTM dataLayer */}
      <CollectionViewTracker
        collectionId={category?.id || slug}
        collectionName={category?.name || 'All Collections'}
        products={displayProducts.slice(0, 20).map((product) => ({
          id: product.variants?.[0]?.id || product.id,
          name: product.name,
          price: product.price,
          category: category?.name,
          variant: product.variants?.[0]?.color?.name,
        }))}
      />

      {/* JSON-LD ItemList Schema for Products */}
      {displayProducts.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              generateItemListSchema({
                name: category?.name || 'Product Collection',
                description: category?.description || `Browse our ${category?.name?.toLowerCase() || 'product'} collection`,
                url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'}/collections/${slug}`,
                numberOfItems: totalVariantCount,
                items: displayProducts.slice(0, 20).map((product, index) => {
                  // Get first variant for display
                  const firstVariant = product.variants?.[0];
                  const firstImage = firstVariant?.images?.[0]?.imageUrl;
                  const totalStock = firstVariant?.inventory?.reduce((sum, inv) => sum + inv.stock, 0) || 0;
                  
                  return {
                    position: index + 1,
                    name: product.name,
                    url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'}/products/${product.slug}`,
                    image: firstImage,
                    images: firstVariant?.images?.map(img => img.imageUrl).filter(Boolean) || [],
                    price: product.price,
                    currency: 'BDT',
                    availability: totalStock > 0 ? 'InStock' : 'OutOfStock',
                    sku: String(firstVariant?.id || product.id),
                    brand: 'Orouwan',
                    category: category?.name,
                    color: firstVariant?.color?.name,
                    size: firstVariant?.inventory?.[0]?.size,
                  };
                }),
              })
            ).replace(/</g, '\\u003c'),
          }}
        />
      )}

      {/* JSON-LD Breadcrumb Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateBreadcrumbSchema([
              { name: 'Home', url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001' },
              { name: category?.name || 'All Collections', url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'}/collections/${slug}` },
            ])
          ).replace(/</g, '\\u003c'),
        }}
      />
    </>
  );
}
