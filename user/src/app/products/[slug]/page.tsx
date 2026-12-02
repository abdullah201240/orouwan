import ProductGallery from "@/components/product/ProductGallery";
import ProductInfo from "@/components/product/ProductInfo";
import YouMayAlsoLike from "@/components/product/YouMayAlsoLike";
import RecentlyViewedTracker from "@/components/product/RecentlyViewedTracker";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { notFound } from "next/navigation";
import { getProducts } from "@/services/products.service";
import { getNavigation } from "@/services/categories.service";
import { getDiscounts } from "@/services/discounts.service";
import { getShippingSettings } from "@/services/shipping-settings.service";
import type { PaginatedResponse, Product, ProductVariant, Discount } from "@/types";
import { generateProductMetadata } from "@/lib/seo-metadata";
import { generateProductSchema, generateProductGroupSchema, generateBreadcrumbSchema } from "@/lib/seo-schema";
import ProductViewTracker from "@/components/seo/ProductViewTracker";
import MetaProductCatalogTags from "@/components/seo/MetaProductCatalogTags";
import { toPlainTextDescription } from "@/lib/clean-description";

// WORLD-CLASS OPTIMIZATION: Use ISR for Product Pages
export const revalidate = 60; // Revalidate every 60 seconds

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
// Use same production URL fallback as seo-metadata.ts — never emit localhost in schema/metadata
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost')
  ? process.env.NEXT_PUBLIC_SITE_URL
  : 'https://orouwan.com';

// Extended product type with requestedVariantSlug from server
interface ProductApiResponse extends Product {
  requestedVariantSlug?: string;
  metaDescription?: string;
  pageTitle?: string;
  metaKeywords?: string;
  shortDescription?: string;
  longDescription?: string;
}

// Transformed product data for UI components
interface TransformedProduct {
  id: string; // Parent product ID
  variantId: string;
  slug: string;
  name: string;
  price: string;
  shortDescription: string;
  longDescription: string;
  description: string;
  images: string[];
  colors: number;
  sizes: string[];
  sizeStock: { [key: string]: number };
  sizeSku?: { [key: string]: string };
  colorName?: string;
  details: string[];
  care: string;
  shipping: {
    insideDhaka: string;
    outsideDhaka: string;
    details?: string;
  };
  collection: string;
  categoryId?: string;
  sizeChartId?: string;
  sizeChart?: any;
  soldOut: boolean;
}

// Transformed variant data for UI components
interface TransformedVariant {
  id: string;
  slug: string;
  colorName?: string;
  colorHex: string;
  image: string;
  images: string[]; // Add images array for color swatches
}

/**
 * Shared fetch helper that Next.js automatically deduplicates
 */
async function getProductData(slug: string): Promise<ProductApiResponse | null> {
  try {
    const response = await fetch(`${API_URL}/products/${slug}`, {
      next: {
        revalidate: 60, // Revalidate every 60 seconds (was 3600)
        tags: [`product-${slug}`], // Add tag for targeted invalidation
      },
    });

    // If product is deleted (404), don't cache it for long
    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      return null;
    }

    return await response.json() as Promise<ProductApiResponse>;
  } catch (error) {
    const isOffline = error instanceof Error && (error.message.includes('fetch failed') || (error as any).cause?.code === 'ECONNREFUSED');
    if (!isOffline) {
      console.warn(`[Product Page] Failed to fetch product "${slug}":`, error instanceof Error ? error.message : 'Unknown error');
    }
    return null;
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductData(slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const apiProductData = product;
  const requestedVariant = product.variants?.find((v) => v.slug === slug) || product.variants?.[0];
  const firstImage = requestedVariant?.images?.[0]?.imageUrl;
  const description = toPlainTextDescription(
    apiProductData.metaDescription || apiProductData.longDescription || product.name
  );

  // Calculate availability from variant stock
  const totalStock = requestedVariant?.inventory?.reduce((sum, inv) => sum + inv.stock, 0) || 0;

  // Collect all variant images for richer OG previews (up to 4)
  const productImages: string[] = [];
  if (firstImage) productImages.push(firstImage);
  // Add more images from the variant (social platforms may show multiple)
  requestedVariant?.images?.slice(1, 4).forEach((img) => {
    if (img.imageUrl) productImages.push(img.imageUrl);
  });

  return generateProductMetadata(
    product.name,
    description,
    slug,
    productImages,
    {
      price: product.price,
      currency: 'BDT',
      availability: totalStock > 0 ? 'InStock' : 'OutOfStock',
      category: product.category?.name,
      productId: String(product.id),          // Parent product ID — matches DataLayer item_id & ProductGroup schema id
      brand: 'Orouwan',                        // Facebook catalog: brand
      itemGroupId: String(product.id),         // Facebook catalog: groups all variants under the same parent
      condition: 'new',                        // Facebook catalog: condition
    }
  );
}

// ─── Static Params ────────────────────────────────────────────────────────────
export async function generateStaticParams() {
  try {
    const response = await getProducts({ status: "active", limit: 500 });
    const products = (response as PaginatedResponse<Product>).data || [];
    return products.map((p: Product) => ({ slug: p.slug }));
  } catch (error) {
    console.warn('[Product Page] Failed to generate static params - will use fallback at runtime:', error instanceof Error ? error.message : 'Unknown error');
    return [];
  }
}

// Allow dynamic params for paths not generated at build time
// This prevents build failures when API is unavailable
export const dynamicParams = true;

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Parallel fetch product, navigation, shipping settings, discounts, and recommendations
  const [
    apiProduct,
    navigationData,
    shippingSettingsResponse,
    activeDiscounts,
    recsResponse,
  ] = await Promise.all([
    getProductData(slug),
    getNavigation().catch(() => []),
    getShippingSettings().catch(() => ({ data: null })),
    getDiscounts({ isActive: true }).catch(() => []),
    getProducts({
      status: "active",
      limit: 8,
      sortBy: "createdAt",
      sortOrder: "desc",
    }).catch(() => ({ data: [] })),
  ]);

  if (!apiProduct) {
    notFound();
  }

  // Get shipping settings from API response
  const shippingSettings = shippingSettingsResponse.data;
  const initialRecommendations = recsResponse?.data || [];

  // Transform logic (keep existing transformation)
  const apiProductData = apiProduct as ProductApiResponse;
  const requestedVariantSlug = apiProductData.requestedVariantSlug;
  const variantsArray: ProductVariant[] = apiProductData.variants || [];
  const requestedVariant: ProductVariant | undefined = requestedVariantSlug
    ? variantsArray.find((v) => v.slug === requestedVariantSlug)
    : variantsArray[0];

  const allImages: string[] = requestedVariant?.images
    ? [...requestedVariant.images]
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((img) => img.imageUrl)
    : [];

  // Calculate total stock for the variant
  const totalStock = requestedVariant?.inventory?.reduce((sum, inv) => sum + inv.stock, 0) || 0;

  // Create a map of size to stock
  const sizeStockMap: { [key: string]: number } = {};
  const sizeSkuMap: { [key: string]: string } = {};
  requestedVariant?.inventory?.forEach((inv) => {
    sizeStockMap[inv.size] = inv.stock;
    if (inv.sku) {
      sizeSkuMap[inv.size] = inv.sku;
    }
  });

  const product: TransformedProduct = {
    id: apiProductData.id, // Add parent product ID
    variantId: requestedVariant?.id || variantsArray[0]?.id,
    slug: requestedVariant?.slug || apiProductData.slug,
    name: apiProductData.name,
    price: `${apiProductData.price}`,
    shortDescription: apiProductData.shortDescription || '',
    longDescription: apiProductData.longDescription || '',
    description: apiProductData.description || '',
    images: allImages.length > 0 ? allImages : [],
    colors: variantsArray.length,
    sizes: requestedVariant?.inventory?.map((inv) => inv.size) || [],
    sizeStock: sizeStockMap,
    sizeSku: sizeSkuMap,
    colorName: requestedVariant?.color?.name,
    details: [],
    care: '',
    shipping: {
      insideDhaka: String(shippingSettings?.dhakaRate ?? 80),
      outsideDhaka: String(shippingSettings?.outsideDhakaRate ?? 130),
      details: apiProductData.category?.shippingDetails || '',
    },
    collection: apiProductData.category?.name || '',
    categoryId: apiProductData.category?.id,
    sizeChartId: apiProductData.sizeChartId,
    sizeChart: (apiProductData as any).sizeChart || undefined,
    soldOut: totalStock === 0,
  };

  const variants: TransformedVariant[] = variantsArray.map((v) => {
    // Get all images for this variant, sorted by sortOrder
    const variantImages = v.images
      ? [...v.images]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((img) => img.imageUrl)
      : [];

    return {
      id: v.id,
      slug: v.slug,
      colorName: v.color?.name,
      colorHex: v.color?.hexCode || "#ddd",
      image: variantImages[0] || "", // First image for backward compatibility
      images: variantImages, // All images for color swatches
    };
  });

  // ── Compute effective price for data layer (mirrors ProductInfo discount logic) ────
  const originalPrice = apiProductData.price;
  let trackerDiscountedPrice: number | undefined;
  let trackerDiscountPercentage: number | undefined;

  const applicablePriceDiscounts = activeDiscounts.filter((discount) => {
    if (!discount.isActive) return false;
    if (discount.type === 'tiered' || discount.type === 'cart_total') return false;
    if (discount.type === 'first_order') return false;
    if (discount.code) return false;
    if (discount.applyToAll) return true;
    const numProductId = Number(apiProductData.id);
    if (numProductId && discount.products?.some((p: any) => Number(p.id) === numProductId)) return true;
    if (apiProductData.categoryId && discount.categories?.some((c: any) => Number(c.id) === Number(apiProductData.categoryId))) return true;
    return false;
  });

  if (applicablePriceDiscounts.length > 0) {
    const d = applicablePriceDiscounts[0] as any; // valueType not in shared Discount type
    if (d.value) {
      if (d.valueType === 'fixed') {
        trackerDiscountedPrice = Math.max(0, originalPrice - d.value);
        trackerDiscountPercentage = ((originalPrice - trackerDiscountedPrice) / originalPrice) * 100;
      } else {
        trackerDiscountPercentage = d.value;
        trackerDiscountedPrice = Math.max(0, originalPrice * (1 - d.value / 100));
      }
    }
  }

  // ── Build absolute URLs and rich payloads for data layer ─────────────────────
  const firstImageUrl = allImages[0] || '';
  const productPageUrl = `${SITE_URL}/products/${product.slug}`;

  // ── Pull extended fields from API (present if backend provides them) ──────────
  const apiExtra = apiProductData as any;

  const productVariantsDataPayload = variantsArray.map((v, index) => {
    const vStock = v.inventory?.reduce((sum, inv) => sum + inv.stock, 0) || 0;
    const vImg = v.images?.[0]?.imageUrl || firstImageUrl;
    return {
      id: v.id,
      productId: product.id,
      sellerSKU: v.inventory?.[0]?.sku || `${product.id}-${v.id}`,
      currentStockQty: vStock,
      isConsignmentSku: false,
      consignmentStockQty: 0,
      totalStockQty: vStock,
      flashSaleCurrentStockQty: 0,
      flashSaleConsignmentStockQty: 0,
      statusId: 1,
      freeItems: '',
      isVariantAvailable: vStock > 0,
      name: v.color?.name ? `Color-${v.color.name}` : `Variant-${v.id}`,
      isDefault: index === 0,
      productVariantImage: vImg,
      price: parseFloat(product.price),
      discountedPrice: trackerDiscountedPrice ?? parseFloat(product.price),
      discountPercentage: trackerDiscountPercentage ?? 0,
      shopSKU: `CU-${product.id}-${v.id}`,
    };
  });

  const servicePayload = apiExtra.service || {
    returnOption: '7 Days Returns',
    returnOptionNote: 'Change of mind is not applicable as a Return Reason.',
    warrantyType: apiExtra.warrantyName || 'Brand Warranty',
    warrantyPeriod: apiExtra.warrantyPeriodName || '3 year',
    warrantyPolicyNote: apiExtra.warrantyPolicy || 'No Warranty for Physical & Burn Damage',
  };

  const soldByPayload = apiExtra.soldBy || {
    soldShopName: apiExtra.shopName || apiExtra.sellerName || 'Orouwan',
    PositiveSellerRating: apiExtra.positiveSellerRating || '94.66',
    shipOnTime: '100%',
    chatResponseRate: '100%',
  };

  const fullProductDescription = toPlainTextDescription(
    apiProductData.longDescription ||
    apiProductData.description ||
    apiProductData.shortDescription ||
    product.name
  );

  return (
    <>
      <Header forceSolid initialNavigation={navigationData} />

      <main id="main" className="pt-15">
        <div className="px-4 md:px-8 pt-6 pb-0 md:pt-10 md:pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
            {/* Left: Gallery — sticky on desktop */}
            <div className="md:sticky md:top-24 md:self-start w-full">
              <ProductGallery
                images={product.images}
                productName={product.name}
              />
            </div>
            {/* Right: Product Info — scrolls naturally */}
            <div className="w-full px-4 md:px-0 md:pt-1">
              <ProductInfo product={product} variants={variants} discounts={activeDiscounts} />
            </div>
          </div>
        </div>


        <YouMayAlsoLike
          initialProducts={initialRecommendations}
          initialDiscounts={activeDiscounts}
          currentProduct={{
            id: product.id,
            slug: product.slug,
            categoryId: product.categoryId,
            collection: product.collection,
            name: product.name,
            price: product.price,
          }}
        />
        <RecentlyViewedTracker slug={slug} />
      </main>

      <Footer />

      {/* Product View Tracking — full Cartup-style rich event */}
      <ProductViewTracker
        productId={String(product.id)}
        productName={product.name}
        price={parseFloat(product.price)}
        discountedPrice={trackerDiscountedPrice}
        discountPercentage={trackerDiscountPercentage}
        category={product.collection}
        brand={apiExtra.brandName || apiExtra.brand?.name || ''}
        variant={product.colorName
          ? `Color-${product.colorName}`
          : requestedVariant?.color?.name
            ? `Color-${requestedVariant.color.name}`
            : ''}
        variantId={String(product.variantId)}
        sellerId={apiExtra.sellerId}
        sellerName={apiExtra.sellerName}
        shopName={apiExtra.shopName}
        rating={apiExtra.ratings}
        reviewCount={apiExtra.totalRating}
        description={fullProductDescription}
        imageUrl={firstImageUrl}
        images={allImages}
        slug={product.slug}
        productUrl={productPageUrl}
        stockQuantity={totalStock}
        wishlistStatus={false}
        isFreeShippingApplied={apiExtra.isFreeShippingApplied ?? true}
        service={servicePayload}
        soldBy={soldByPayload}
        productVariantsData={productVariantsDataPayload}
      />

      {/* Meta Pixel / Facebook Catalog OpenGraph Microdata Tags (with property attribute) */}
      <MetaProductCatalogTags
        id={String(product.id)}
        name={product.name}
        description={fullProductDescription}
        url={`${SITE_URL}/products/${product.slug}`}
        imageUrl={firstImageUrl}
        additionalImages={allImages.slice(1)}
        price={trackerDiscountedPrice ?? parseFloat(product.price)}
        currency="BDT"
        availability={product.soldOut ? 'out of stock' : 'in stock'}
        brand="Orouwan"
        condition="new"
        itemGroupId={String(product.id)}
        category={product.collection}
      />

      {/* Primary JSON-LD Product Schema (Meta catalog & Search engines expect @type: "Product") */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateProductSchema({
              id: String(product.id),       // Parent product ID — consistent with Meta Pixel item_id & catalog ID
              name: product.name,
              slug: product.slug,
              description: fullProductDescription,
              price: parseFloat(product.price),
              currency: 'BDT',
              availability: product.soldOut ? 'OutOfStock' : 'InStock',
              images: product.images,
              category: product.collection,
              brand: 'Orouwan',
              sku: String(product.id),
              url: `${SITE_URL}/products/${product.slug}`,
              color: requestedVariant?.color?.name || product.colorName || undefined,
              size: requestedVariant?.inventory?.[0]?.size,
              ...(trackerDiscountedPrice !== undefined && trackerDiscountedPrice < parseFloat(product.price) && {
                discount: {
                  type: 'fixed_amount',
                  salePrice: trackerDiscountedPrice,
                },
              }),
              shipping: {
                dhakaRate: shippingSettings?.dhakaRate || 0,
                subDhakaRate: shippingSettings?.subDhakaRate || 0,
                outsideDhakaRate: shippingSettings?.outsideDhakaRate || 0,
                shippingCurrency: 'BDT',
                deliveryTime: { dhaka: { min: 1, max: 2 }, outsideDhaka: { min: 3, max: 5 } },
                handlingTime: { min: 0, max: 1 },
                shippingDestination: 'BD',
              },
              returnPolicy: {
                returnPolicyCategory: 'MerchantReturnFiniteReturnWindow',
                merchantReturnDays: 7,
                applicableCountry: 'BD',
                returnMethod: 'ReturnByMail',
                returnFees: 'ReturnShippingFees',
                returnShippingFeesAmount: { value: shippingSettings?.dhakaRate || 0, currency: 'BDT' },
              },
            })
          ).replace(/</g, '\\u003c'),
        }}
      />

      {/* Additional JSON-LD ProductGroup Schema if variants exist (for Google variant indexing) */}
      {variants.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              generateProductGroupSchema({
                id: String(product.id),
                name: product.name,
                slug: product.slug,
                description: fullProductDescription,
                price: parseFloat(product.price),
                currency: 'BDT',
                availability: product.soldOut ? 'OutOfStock' : 'InStock',
                images: product.images,
                category: product.collection,
                brand: 'Orouwan',
                sku: String(product.id),
                url: `${SITE_URL}/products/${product.slug}`,
                color: requestedVariant?.color?.name || product.colorName || undefined,
                size: requestedVariant?.inventory?.[0]?.size,
                shipping: {
                  dhakaRate: shippingSettings?.dhakaRate || 0,
                  subDhakaRate: shippingSettings?.subDhakaRate || 0,
                  outsideDhakaRate: shippingSettings?.outsideDhakaRate || 0,
                  shippingCurrency: 'BDT',
                  deliveryTime: { dhaka: { min: 1, max: 2 }, outsideDhaka: { min: 3, max: 5 } },
                  handlingTime: { min: 0, max: 1 },
                  shippingDestination: 'BD',
                },
                returnPolicy: {
                  returnPolicyCategory: 'MerchantReturnFiniteReturnWindow',
                  merchantReturnDays: 7,
                  applicableCountry: 'BD',
                  returnMethod: 'ReturnByMail',
                  returnFees: 'ReturnShippingFees',
                  returnShippingFeesAmount: { value: shippingSettings?.dhakaRate || 0, currency: 'BDT' },
                },
                variants: variantsArray.flatMap((v) =>
                  v.inventory?.map((inv) => ({
                    sku: `${v.id}-${inv.size}`,
                    color: v.color?.name,
                    size: inv.size,
                    images: v.images?.map(img => img.imageUrl).filter(Boolean) || [],
                    stock: inv.stock,
                    price: parseFloat(product.price),
                  })) || []
                ),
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
              { name: 'Home', url: SITE_URL },
              { name: product.collection || 'Collections', url: `${SITE_URL}/collections/${apiProductData.category?.slug || 'all'}` },
              { name: product.name, url: `${SITE_URL}/products/${product.slug}` },
            ])
          ).replace(/</g, '\\u003c'),
        }}
      />
    </>
  );
}
