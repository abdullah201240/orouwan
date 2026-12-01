import type { Product, ProductVariant } from "@/types";

export interface ProductCardData {
  variantId: string;
  slug: string;
  name: string;
  price: string;
  colors: number;
  soldOut: boolean;
  category: string[];
  image: string;
  hoverImage?: string;
  images?: string[];
  sizes?: string[];
  sizeStock?: { [key: string]: number };
  fabric?: string;
  colorName?: string;
  colorNames?: string[];
  rawPrice: number;
  discountedPrice?: number;
  discountType?: string;
  discountValue?: number;
  tiers?: { min: number; value: number }[];
}

export function transformVariantToCardData(
  product: Product,
  variant: ProductVariant,
  tiers?: { min: number; value: number }[],
  discounts?: any[],
): ProductCardData {
  const variantStock = variant.inventory.reduce(
    (sum, inv) => sum + inv.stock,
    0,
  );

  // Sort images by sortOrder
  const sortedImages = [...(variant.images || [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  // Get the default image index (falls back to 0 if not set)
  const defaultIndex = variant.defaultImageIndex ?? 0;

  // Get the default image (main display image)
  const defaultImage =
    sortedImages[defaultIndex]?.imageUrl || sortedImages[0]?.imageUrl || "/placeholder-product.svg";

  // Get the hover image (use 2nd image always if available)
  let hoverImage: string | undefined;
  // If there's a 2nd image, use it for hover
  if (sortedImages.length >= 2) {
    // Use index 1 (the second image) for hover
    hoverImage = sortedImages[1]?.imageUrl || undefined;
  }

  const colorNames = (product.variants || [])
    .map((v) => v.color?.name || "")
    .filter(Boolean);

  // Create a map of size to stock
  const sizeStockMap: { [key: string]: number } = {};
  variant.inventory.forEach((inv) => {
    sizeStockMap[inv.size] = inv.stock;
  });

  // Calculate discount price
  let discountedPrice: number | undefined;
  let discountType: string | undefined;
  let discountValue: number | undefined;

  if (discounts && discounts.length > 0) {
    const originalPrice = Number(product.price);

    // Find applicable discounts (excluding tiered, cart_total, and coupon-based discounts)
    // Coupon-based discounts (with a code) should ONLY reduce price after the coupon is applied at checkout
    // — never shown as a strikethrough price on product cards.
    const applicableDiscounts = discounts.filter((discount) => {
      if (!discount.isActive) {
        return false;
      }
      // Exclude discount types that don't produce a visible per-product price
      if (discount.type === 'tiered' || discount.type === 'cart_total') {
        return false;
      }
      // *** KEY FIX: Exclude any discount that requires a coupon code ***
      // These must not show a sale price on product cards — they only apply after
      // the customer enters the code at checkout.
      if (discount.code) {
        return false;
      }

      if (discount.applyToAll) {
        return true;
      }

      // Check if discount applies to this specific product
      const productMatch = discount.products?.some((p: any) => {
        return p.id === product.id;
      });

      if (productMatch) return true;

      // Check if discount applies to this product's category
      const categoryMatch = product.categoryId && discount.categories?.some((c: any) => {
        return c.id === product.categoryId;
      });

      if (categoryMatch) return true;

      return false;
    });

    if (applicableDiscounts.length > 0) {
      const discount = applicableDiscounts[0];

      if (discount.type === 'percentage') {
        const percentage = Number(discount.value) || 0;
        const discountAmount = (originalPrice * percentage) / 100;
        discountedPrice = originalPrice - discountAmount;
        discountType = 'percentage';
        discountValue = percentage;
      } else if (discount.type === 'fixed_amount') {
        const fixedAmount = Number(discount.value) || 0;
        discountedPrice = Math.max(0, originalPrice - fixedAmount);
        discountType = 'fixed';
        discountValue = fixedAmount;
      } else if (discount.type === 'first_order') {
        const valueType = discount.valueType || 'percentage';
        if (valueType === 'percentage') {
          const percentage = Number(discount.value) || 0;
          const discountAmount = (originalPrice * percentage) / 100;
          discountedPrice = originalPrice - discountAmount;
          discountType = 'percentage';
          discountValue = percentage;
        } else {
          const fixedAmount = Number(discount.value) || 0;
          discountedPrice = Math.max(0, originalPrice - fixedAmount);
          discountType = 'fixed';
          discountValue = fixedAmount;
        }
      }
    }
  }

  // Handle tiers
  let productTiers = tiers;

  if (discounts && discounts.length > 0 && !tiers) {
    // If tiers were not explicitly passed, try to find an applicable tiered discount
    const tieredDiscount = discounts.find(d => d.type === 'tiered' && d.isActive);
    if (tieredDiscount) {
      let applies = false;
      if (tieredDiscount.applyToAll) applies = true;
      else if (tieredDiscount.products?.some((p: any) => p.id === product.id)) applies = true;
      else if (product.categoryId && tieredDiscount.categories?.some((c: any) => c.id === product.categoryId)) applies = true;

      if (applies && tieredDiscount.tiers) {
        productTiers = tieredDiscount.tiers;
      }
    }
  }

  return {
    variantId: String(variant.id),
    slug: variant.slug, // Use variant slug, not product slug
    name: product.name,
    price: `TK ${Number(product.price).toLocaleString()}`,
    colors: (product.variants || []).length, // Show actual variant count
    soldOut: variantStock === 0,
    category: [product.category?.slug || "all"],
    image: defaultImage,
    hoverImage: hoverImage || undefined,
    images: sortedImages.map((img) => img.imageUrl),
    sizes: variant.inventory.map((inv) => inv.size) || [],
    sizeStock: sizeStockMap,
    fabric: product.fabric?.name,
    colorName: variant.color?.name,
    colorNames,
    rawPrice: Number(product.price),
    discountedPrice,
    discountType,
    discountValue,
    tiers: productTiers || undefined,
  };
}

export function transformProductToCardData(
  product: Product,
  tiers?: { min: number; value: number }[],
  discounts?: any[],
): ProductCardData[] {
  // Transform each variant into its own product card
  // Handle case where variants might be undefined
  const variants = product.variants || [];

  // If no variants, create a single card from the product itself
  if (variants.length === 0) {
    return [{
      variantId: String(product.id),
      slug: product.slug,
      name: product.name,
      price: `TK ${Number(product.price).toLocaleString()}`,
      colors: 0,
      soldOut: false, // Don't show as sold out - stock info unavailable
      category: [product.category?.slug || "all"],
      image: "/placeholder-product.svg", // Use placeholder image
      hoverImage: undefined,
      images: ["/placeholder-product.svg"],
      sizes: [],
      sizeStock: {},
      fabric: product.fabric?.name,
      colorName: undefined,
      colorNames: [],
      rawPrice: Number(product.price),
    }];
  }

  return variants.map((variant) =>
    transformVariantToCardData(product, variant, tiers, discounts),
  );
}

export function transformProductsToCardData(
  products: Product[],
  tiers?: { min: number; value: number }[],
  discounts?: any[],
): ProductCardData[] {
  // Flatten all variants from all products into individual cards
  return products.flatMap((product) => transformProductToCardData(product, tiers, discounts));
}

/**
 * Transforms a product into a SINGLE card, picking the best-stocked variant.
 * This avoids showing multiple dead/sold-out variant cards for the same product
 * in recommendation lists (e.g. CartSheet "You May Also Like").
 */
export function transformProductToSingleCard(
  product: Product,
  tiers?: { min: number; value: number }[],
  discounts?: any[],
): ProductCardData | null {
  const variants = product.variants || [];
  if (variants.length === 0) return null;

  // Pick the variant with the most total stock; fall back to first variant
  const bestVariant = variants.reduce((best, v) => {
    const bestStock = best.inventory.reduce((s, i) => s + i.stock, 0);
    const vStock = v.inventory.reduce((s, i) => s + i.stock, 0);
    return vStock > bestStock ? v : best;
  }, variants[0]);

  return transformVariantToCardData(product, bestVariant, tiers, discounts);
}

/**
 * Transforms an array of products into one card each (deduplicated by best variant).
 * Null results are filtered out.
 */
export function transformProductsToSingleCards(
  products: Product[],
  tiers?: { min: number; value: number }[],
  discounts?: any[],
): ProductCardData[] {
  return products
    .map((product) => transformProductToSingleCard(product, tiers, discounts))
    .filter((card): card is ProductCardData => card !== null);
}
