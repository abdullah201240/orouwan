'use client';

/**
 * Product View Tracker Component
 * Tracks product views for analytics via dataLayer (GTM) and Meta Pixel (fbq).
 *
 * Fires the `view_item` GA4 event + `ViewContent` Meta Pixel event with the
 * full Cartup-style rich parameter set:
 *   - discounted_price, discount_percentage
 *   - variant_id, variant_name
 *   - brand_name, category_name
 *   - seller_id, seller_name, shop_name
 *   - product_rating, number_of_reviews
 *   - product_description, product_image_url, product_url
 *   - wishlist_status (false on initial view)
 *   - time_spent (epoch timestamp at the moment the page was viewed)
 *
 * Uses useRef + a global timestamp cache to ensure the event fires ONCE per
 * unique product visit (prevents duplicate triggers in React 18 Strict Mode).
 */

import { useEffect, useRef } from 'react';
import { trackViewItem } from './DataLayer';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProductViewTrackerProps {
  // ── Core / GA4 ─────────────────────────────────────────────────────────────
  productId: string;           // Parent product ID
  productName: string;
  price: number;               // Original full price
  discountedPrice?: number;    // Effective discounted price (pass when a discount applies)
  discountPercentage?: number; // e.g. 18  (for 18% off)
  category?: string;           // Category name  e.g. "Routers"
  brand?: string;              // Brand name     e.g. "Ruijie"
  variant?: string;            // Variant label  e.g. "Color-Black"
  variantId?: string;          // Variant-level ID (numeric string)
  // ── Seller / Shop ───────────────────────────────────────────────────────────
  sellerId?: string | number;  // e.g. 5311
  sellerName?: string;         // e.g. "Md Nazrul Islam Khan"
  shopName?: string;           // e.g. "Janani Computers (CTG)"
  // ── Social proof ────────────────────────────────────────────────────────────
  rating?: number;             // e.g. 4.89
  reviewCount?: number;        // e.g. 37
  // ── Content ─────────────────────────────────────────────────────────────────
  description?: string;        // Full product description
  imageUrl?: string;           // Absolute URL of the first product image
  images?: string[];
  slug?: string;
  productUrl?: string;         // Canonical product URL (defaults to window.location.href)
  // ── Engagement & Inventory ──────────────────────────────────────────────────
  wishlistStatus?: boolean;    // false on initial view; true if already in wishlist
  stockQuantity?: number;      // Total units in stock for this variant
  isFreeShippingApplied?: boolean;
  service?: any;
  soldBy?: any;
  productVariantsData?: any[];
}

// Global cache to prevent double-firing view_item within a short timeframe
const lastTrackedTime: { [productId: string]: number } = {};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProductViewTracker({
  productId,
  productName,
  price,
  discountedPrice,
  discountPercentage,
  category,
  brand,
  variant,
  variantId,
  sellerId,
  sellerName,
  shopName,
  rating,
  reviewCount,
  description,
  imageUrl,
  images,
  slug,
  productUrl,
  wishlistStatus = false,
  stockQuantity,
  isFreeShippingApplied,
  service,
  soldBy,
  productVariantsData,
}: ProductViewTrackerProps) {
  const trackedIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Prevent double-render trigger inside standard react cycles
    if (trackedIdRef.current === productId) return;

    // Prevent double-render triggers on mount/unmount double runs (Strict Mode / transitions)
    const now = Date.now();
    const lastTime = lastTrackedTime[productId] || 0;
    if (now - lastTime < 1000) return;

    // Mark as tracked
    trackedIdRef.current = productId;
    lastTrackedTime[productId] = now;

    // Resolve the canonical product URL — prefer explicit prop, fall back to window
    const resolvedUrl =
      productUrl ||
      (typeof window !== 'undefined' ? window.location.href : '');

    trackViewItem({
      // ── GA4 standard ──────────────────────────────────────────────────────
      item_id: productId,
      item_name: productName,
      price,
      discounted_price: discountedPrice,
      discount_percentage: discountPercentage,
      item_category: category,
      item_brand: brand,
      item_variant: variant,
      variant_id: variantId,
      // ── Extended / Meta Pixel custom params ────────────────────────────────
      seller_id: sellerId,
      seller_name: sellerName,
      shop_name: shopName,
      product_rating: rating,
      number_of_reviews: reviewCount,
      product_description: description,
      product_image_url: imageUrl,
      images,
      slug,
      product_url: resolvedUrl,
      stock_quantity: stockQuantity,
      wishlist_status: wishlistStatus,
      time_spent: now, // epoch ms at the moment of view — matches Cartup format
      isFreeShippingApplied,
      service,
      soldBy,
      productVariantsData,
    });
  }, [
    productId,
    productName,
    price,
    discountedPrice,
    discountPercentage,
    category,
    brand,
    variant,
    variantId,
    sellerId,
    sellerName,
    shopName,
    rating,
    reviewCount,
    description,
    imageUrl,
    images,
    slug,
    productUrl,
    wishlistStatus,
    stockQuantity,
    isFreeShippingApplied,
    service,
    soldBy,
    productVariantsData,
  ]);

  return null;
}
