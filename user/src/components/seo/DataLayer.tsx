'use client';

/**
 * Data Layer Component for Google Tag Manager & Analytics
 * Initializes window.dataLayer and provides tracking utilities
 * Respects user consent preferences for GDPR compliance
 */

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/context/CookieConsentContext';
import { getCookie } from '@/lib/cookies';
import { useSession } from '@/lib/auth-client';

// ── Meta Pixel external_id helper ─────────────────────────────────────────────
// SHA-256 hash via Web Crypto API — runs client-side, no dependency needed.
// Meta requires external_id to be lowercased + trimmed before hashing.
async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value.trim().toLowerCase());
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const FB_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '';

// Extend Window interface to include dataLayer and Meta Pixel fbq
declare global {
  interface Window {
    dataLayer: Array<Record<string, any>>;
    fbq: (...args: any[]) => void;
  }
}

export function pushToDataLayer(data: Record<string, any>): void {
  if (typeof window !== 'undefined') {
    // ALWAYS initialize dataLayer if undefined to prevent dropped events on early page render
    window.dataLayer = window.dataLayer || [];

    // Passive analytics events — require user consent before firing
    // These events fire automatically without user action (page views, impressions, etc.)
    const requiresAnalyticsConsent = [
      'page_view',
      'view_item',
      'view_item_list',
      'select_item',
      'view_cart',
      'view_promotion',
      'select_promotion',
      'search',
    ].includes(data.event);

    // User-initiated e-commerce events — ALWAYS fire when user clicks
    // These are triggered by explicit user action and must not be silently blocked
    // (add_to_cart, purchase, checkout steps, remove_from_cart, add_to_wishlist)
    const isUserInitiated = [
      'add_to_cart',
      'remove_from_cart',
      'begin_checkout',
      'add_shipping_info',
      'add_payment_info',
      'purchase',
      'refund',
      'add_to_wishlist',
    ].includes(data.event);

    if (requiresAnalyticsConsent) {
      // Get consent state from cookie
      const savedConsent = getCookie('orouwan_consent');

      if (savedConsent) {
        try {
          const consent = JSON.parse(savedConsent);
          // Block passive analytics events if analytics consent denied
          if (!consent.analytics) {
            return;
          }
        } catch {
          // If can't parse consent, don't track passive events
          return;
        }
      } else {
        // No consent decision yet — block passive events until user decides
        return;
      }
    }
    // isUserInitiated events skip the consent gate entirely — they always fire

    // Clone payload so caller object is not mutated
    const payload: Record<string, any> = { ...data };

    // Normalize ecommerce data for GA4 only (Meta Pixel fields removed)
    if (payload.ecommerce) {
      const ee = { ...payload.ecommerce };

      // Ensure `ecommerce.items` exists (GA4 standard - single source of truth)
      if (!ee.items || !Array.isArray(ee.items) || ee.items.length === 0) {
        if (ee.detail?.products && Array.isArray(ee.detail.products) && ee.detail.products.length > 0) {
          ee.items = ee.detail.products.map((p: any) => ({
            item_id: String(p.id || p.item_id || p.sku || ''),
            item_name: p.name || p.item_name || '',
            price: Number(p.price ?? 0),
            quantity: Number(p.quantity ?? 1),
            item_category: p.category || p.item_category || '',
            item_variant: p.variant || p.item_variant || '',
            item_brand: p.brand || p.item_brand || 'Orouwan',
          }));
          // Remove legacy Enhanced Ecommerce format
          delete ee.detail;
        }
      }

      // Set GA4 ecommerce fields
      payload.ecommerce = ee;
    }

    // Clear previous ecommerce object before pushing new event (Google best practice)
    if (payload.ecommerce) {
      window.dataLayer.push({ ecommerce: null });
    }
    window.dataLayer.push(payload);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Meta Pixel — direct fbq() caller
//
// GTM's Meta Pixel tag only passes parameters that are explicitly mapped in
// its UI. Even though the data layer has content_name, contents, num_items,
// etc., GTM ignores them unless each one is manually mapped as a variable.
//
// Solution: call window.fbq() DIRECTLY from code with all parameters.
// This bypasses GTM's Meta Pixel tag entirely and guarantees Meta receives
// the complete, correct event data on every call.
//
// If your GTM also has a Meta Pixel tag firing the same event, you have
// two options to prevent duplicates:
//   A) Delete the Meta Pixel ViewContent/Purchase tags from GTM (recommended)
//   B) Keep them — Meta Pixel deduplicates by eventID automatically
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fire a Meta Pixel event directly via fbq() — bypasses GTM's parameter mapping.
 *
 * The Pixel (fbq) is loaded/initialized by GTM's base Meta Pixel tag, which
 * runs *after* React hydration. That means window.fbq is frequently NOT ready
 * at the moment a page fires view_item/add_to_cart, so a naive
 * `if (!window.fbq) return` would silently DROP the direct event — leaving only
 * GTM's own tag, which forwards just the handful of parameters mapped in its UI
 * (content_ids, content_type, value, currency) and omits content_name /
 * content_category / content_variant.
 *
 * To guarantee the COMPLETE parameter set (incl. content_category) reaches Meta
 * on every event, we QUEUE each call and flush it the instant fbq becomes
 * available. We deliberately wait for GTM to define+init fbq (rather than
 * defining our own stub) so tracked events are never queued ahead of the
 * Pixel's init call and therefore always attribute correctly.
 *
 * NOTE: to avoid duplicate events, keep GTM's *base* Meta Pixel tag (it loads +
 * initializes fbq) but disable GTM's Meta *event* tags (ViewContent, AddToCart,
 * InitiateCheckout, Purchase). Those events are now fired directly from here.
 */
type PendingFbqCall = {
  eventName: string;
  params: Record<string, any>;
  eventID?: string;
};

let fbqPendingQueue: PendingFbqCall[] = [];
let fbqPollTimer: ReturnType<typeof setInterval> | null = null;
let fbqPollStartedAt = 0;
const FBQ_MAX_WAIT_MS = 15000; // stop waiting after 15s so the timer can't leak

// ── Meta Pixel Interceptor & Deduplicator ─────────────────────────────────
// Intercepts window.fbq calls to automatically filter out duplicate events
// (e.g. bare PageView or ViewContent calls fired by GTM when our code already
// sent the complete event with rich parameters).
const fbqRecentEvents = new Map<string, { time: number; isRich: boolean }>();

function setupFbqDeduplicator(): void {
  if (typeof window === 'undefined') return;
  if ((window as any).__fbq_dedup_installed) return;
  if (typeof window.fbq !== 'function') return;

  const originalFbq = window.fbq;

  const wrappedFbq = function (...args: any[]) {
    const action = args[0];
    const eventName = args[1];
    const params = args[2];
    const opts = args[3];

    if ((action === 'track' || action === 'trackCustom') && typeof eventName === 'string') {
      const now = Date.now();
      const currentPath = window.location.pathname;
      const eventKey = `${eventName}_${currentPath}`;
      const lastCall = fbqRecentEvents.get(eventKey);
      const lastTime = lastCall?.time || 0;
      const lastWasRich = lastCall?.isRich || false;

      // Deduplicate PageView (allow max 1 per 2 seconds per pathname)
      if (eventName === 'PageView') {
        if (now - lastTime < 2000) {
          return; // Drop duplicate PageView call
        }
        fbqRecentEvents.set(eventKey, { time: now, isRich: true });
      }

      // Deduplicate ViewContent / AddToCart / InitiateCheckout / Purchase
      if (['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'].includes(eventName)) {
        const isRichCall = Boolean(
          params &&
          (params.content_name || params.content_category || params['Brand Name'] || params['product_description'] || opts?.eventID)
        );

        if (now - lastTime < 2000) {
          // If a call already fired recently for this page/event:
          // If current call is NOT rich, drop it.
          // If current call IS rich, but previous call was ALSO rich, drop it.
          // If current call IS rich and previous call was NOT rich (e.g. GTM bare fallback), allow this rich call!
          if (!isRichCall || lastWasRich) {
            return;
          }
        }
        fbqRecentEvents.set(eventKey, { time: now, isRich: isRichCall });
      }
    }

    return originalFbq.apply(window.fbq, args as any);
  };

  // Preserve attached properties (loaded, queue, push, etc.)
  Object.assign(wrappedFbq, originalFbq);
  window.fbq = wrappedFbq as any;
  (window as any).__fbq_dedup_installed = true;
}

function flushFbqQueue(): void {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;

  setupFbqDeduplicator();

  const pending = fbqPendingQueue;
  fbqPendingQueue = [];

  for (const call of pending) {
    if (call.eventID) {
      // Pass eventID for Conversions API server-side deduplication
      window.fbq('track', call.eventName, call.params, { eventID: call.eventID });
    } else {
      window.fbq('track', call.eventName, call.params);
    }
  }

  if (fbqPollTimer) {
    clearInterval(fbqPollTimer);
    fbqPollTimer = null;
  }
}

function fireFbq(
  eventName: string,
  params: Record<string, any>,
  eventID?: string
): void {
  if (typeof window === 'undefined') return;

  // Never drop the event — queue it so it survives the fbq-not-ready race.
  fbqPendingQueue.push({ eventName, params, eventID });

  // fbq already loaded (GTM initialized the Pixel) → send immediately.
  if (typeof window.fbq === 'function') {
    flushFbqQueue();
    return;
  }

  // Otherwise poll until GTM loads + initializes the Pixel, then flush in order.
  if (fbqPollTimer) return; // a poller is already running
  fbqPollStartedAt = Date.now();
  fbqPollTimer = setInterval(() => {
    if (typeof window.fbq === 'function') {
      flushFbqQueue();
    } else if (Date.now() - fbqPollStartedAt > FBQ_MAX_WAIT_MS) {
      // Give up so we don't run an endless timer; drop stale pending events.
      if (fbqPollTimer) {
        clearInterval(fbqPollTimer);
        fbqPollTimer = null;
      }
      fbqPendingQueue = [];
    }
  }, 200);
}

export default function DataLayer() {
  const pathname = usePathname();
  const { consent } = useConsent();
  const { data: session } = useSession();

  useEffect(() => {
    // Initialize dataLayer
    window.dataLayer = window.dataLayer || [];

    // Only track page_view if analytics consent granted
    if (consent.analytics) {
      pushToDataLayer({
        event: 'page_view',
        page_path: pathname,
        page_title: document.title,
      });
    }
  }, [pathname, consent.analytics]);

  useEffect(() => {
    if (session?.user?.id) {
      const userId = String(session.user.id);

      // Push plain user_id to GA4 data layer
      pushToDataLayer({
        event: 'user_login_state',
        user_id: userId,
      });

      // Hash the user ID and associate it with the Meta Pixel as external_id.
      // Calling fbq('init') again with external_id is the standard Meta approach —
      // it updates the user-data object for ALL subsequent events on this page
      // without firing a duplicate PageView or resetting the pixel.
      if (FB_PIXEL_ID) {
        sha256Hex(userId)
          .then((hashedId) => {
            if (typeof window.fbq === 'function') {
              window.fbq('init', FB_PIXEL_ID, { external_id: hashedId });
            }
            // Persist for the session so CAPI dedup works across navigations
            try {
              sessionStorage.setItem('meta_external_id', hashedId);
            } catch {
              // sessionStorage may be unavailable in some contexts — fail silently
            }
          })
          .catch(() => {
            // Web Crypto not available (very rare) — skip external_id silently
          });
      }
    }
  }, [session]);

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Meta / Facebook Pixel — root-level parameter helpers
//
// Meta Pixel requires its own field names (content_name, content_category,
// content_variant, content_ids, content_type, num_items) and they CANNOT be
// nested inside the GA4 `ecommerce` object — they must live at the ROOT of the
// dataLayer push so GTM Data Layer Variables (variable path = 'content_name')
// can read them directly without any JavaScript macro.
// ─────────────────────────────────────────────────────────────────────────────

interface MetaItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity?: number;
  item_category?: string;
  item_variant?: string;
}

/**
 * Fire a single-product Meta Pixel event (ViewContent, AddToCart, etc.)
 * Pushes to GTM data layer AND fires fbq() directly with the full parameter set.
 *
 * @param extraParams  Optional additional custom parameters merged into the fbq() call.
 *                     Use this to forward non-standard fields (brand_name, seller_id, etc.)
 *                     that Meta Pixel accepts as custom event parameters.
 */
function metaSingle(
  fbqEventName: string,
  item: MetaItem,
  value?: number,
  currency = 'BDT',
  extraParams: Record<string, any> = {}
) {
  const eventID = extraParams.eventID || `${fbqEventName}_${item.item_id}_${Date.now()}`;
  const metaParams = {
    content_ids: [String(item.item_id)],
    content_type: 'product',
    content_name: item.item_name || '',
    content_category: item.item_category || '',
    content_variant: item.item_variant || '',
    // `contents` array — required for Dynamic Product Ads & full Event Manager display
    contents: [
      {
        id: String(item.item_id),
        quantity: item.quantity ?? 1,
        item_price: Number(item.price),
      },
    ],
    value: value ?? item.price,
    currency,
    num_items: item.quantity ?? 1,
    // Merge any extra custom parameters (brand_name, seller_id, ratings, etc.)
    ...extraParams,
  };

  // ✔ Fire DIRECTLY to Meta Pixel — no GTM mapping needed
  fireFbq(fbqEventName, metaParams, eventID);

  // Return flat fields for the GTM data layer push (for GA4 / other tags)
  return { eventID, ...metaParams };
}

/**
 * Fire a multi-product Meta Pixel event (Purchase, InitiateCheckout, etc.)
 * Pushes to GTM data layer AND fires fbq() directly with the full parameter set.
 */
function metaMulti(
  fbqEventName: string,
  items: MetaItem[],
  value: number,
  currency = 'BDT',
  extraParams: Record<string, any> = {}
) {
  const first = items[0];
  const totalQty = items.reduce((s, i) => s + (i.quantity ?? 1), 0);
  const eventID = `${fbqEventName}_${Date.now()}`;
  const metaParams = {
    content_ids: items.map((i) => String(i.item_id)),
    content_type: 'product',
    content_name: items.length === 1
      ? (first?.item_name || '')
      : items.map((i) => i.item_name).join(', '),
    content_category: first?.item_category || '',
    content_variant: first?.item_variant || '',
    // `contents` array — required for Dynamic Product Ads & full Event Manager display
    contents: items.map((i) => ({
      id: String(i.item_id),
      quantity: i.quantity ?? 1,
      item_price: Number(i.price),
    })),
    value,
    currency,
    num_items: totalQty,
    ...extraParams,
  };

  // ✔ Fire DIRECTLY to Meta Pixel — no GTM mapping needed
  fireFbq(fbqEventName, metaParams, eventID);

  // Return flat fields for the GTM data layer push (for GA4 / other tags)
  return { eventID, ...metaParams };
}

/**
 * E-commerce Event Tracking Functions
 */

export function trackViewItem(data: {
  // ── GA4 standard fields ───────────────────────────────────────────────────
  item_id: string | number;   // Parent product ID
  item_name: string;
  price: number;             // Original / full price
  discounted_price?: number; // Effective price after discount (= value sent to Meta)
  discount_percentage?: number;
  currency?: string;
  item_category?: string;
  item_brand?: string;
  item_variant?: string;     // e.g. "Color-Black"
  variant_id?: string | number; // Variant-level ID
  quantity?: number;
  stock_quantity?: number;   // Total units currently in stock for this variant
  // ── Extended fields — Meta Pixel custom params + GTM rich data ────────────
  seller_id?: string | number;
  seller_name?: string;
  shop_name?: string;
  product_rating?: number;        // e.g. 4.89
  number_of_reviews?: number;     // e.g. 37
  product_description?: string;   // Full product description
  product_image_url?: string;     // First image absolute URL
  video_url?: string;             // Optional video URL
  product_url?: string;           // Canonical product page URL
  wishlist_status?: boolean;      // false on first view; true if already wishlisted
  time_spent?: number;            // Date.now() at moment of view (epoch ms)

  // ── Deep Cartup / E-commerce backend parameters ───────────────────────────
  isFreeShippingApplied?: boolean;
  freeShippingStartAt?: string | null;
  freeShippingEndAt?: string | null;
  isDropToHub?: boolean;
  isPackageBySeller?: boolean;
  service?: {
    returnOption?: string;
    returnOptionNote?: string;
    warrantyType?: string;
    warrantyPeriod?: string;
    warrantyPolicyNote?: string;
  };
  soldBy?: {
    soldShopName?: string;
    PositiveSellerRating?: string;
    shipOnTime?: string;
    chatResponseRate?: string;
  };
  productVariantsData?: Array<{
    id: string | number;
    productId: string | number;
    sellerSKU?: string;
    currentStockQty: number;
    isConsignmentSku: boolean;
    consignmentStockQty: number;
    totalStockQty: number;
    flashSaleCurrentStockQty?: number;
    flashSaleConsignmentStockQty?: number;
    statusId?: number;
    freeItems?: string;
    isVariantAvailable?: boolean;
    name?: string;
    isDefault?: boolean;
    productVariantImage?: string;
    price: number;
    discountedPrice?: number;
    discountPercentage?: number;
    shopSKU?: string;
  }>;
  images?: string[];
  slug?: string;
}): void {
  const effectivePrice = data.discounted_price ?? data.price;
  const currency = data.currency || 'BDT';
  const qty = data.quantity || 1;

  const numericId = data.item_id !== undefined && data.item_id !== '' && !isNaN(Number(data.item_id)) ? Number(data.item_id) : data.item_id;
  const numericVariantId = data.variant_id !== undefined && data.variant_id !== '' && !isNaN(Number(data.variant_id)) ? Number(data.variant_id) : numericId;
  const numericSellerId = data.seller_id !== undefined && data.seller_id !== '' && !isNaN(Number(data.seller_id)) ? Number(data.seller_id) : (data.seller_id ?? '');

  const timeSpentVal = data.time_spent ?? Date.now();
  const calculatedEventID = `ViewContent_${numericId}_${timeSpentVal}`;

  // Build variants data if not provided directly
  const defaultVariantsData = data.productVariantsData && data.productVariantsData.length > 0
    ? data.productVariantsData.map((v) => ({
        ...v,
        id: !isNaN(Number(v.id)) ? Number(v.id) : v.id,
        productId: !isNaN(Number(v.productId)) ? Number(v.productId) : v.productId,
        currentStockQty: Number(v.currentStockQty) || 0,
        totalStockQty: Number(v.totalStockQty) || 0,
      }))
    : [
        {
          id: numericVariantId,
          productId: numericId,
          sellerSKU: `${data.item_id}-${data.variant_id || 'default'}`,
          currentStockQty: data.stock_quantity ?? 0,
          isConsignmentSku: false,
          consignmentStockQty: 0,
          totalStockQty: data.stock_quantity ?? 0,
          flashSaleCurrentStockQty: 0,
          flashSaleConsignmentStockQty: 0,
          statusId: 1,
          freeItems: '',
          isVariantAvailable: (data.stock_quantity ?? 0) > 0,
          name: data.item_variant || '',
          isDefault: true,
          productVariantImage: data.product_image_url || '',
          price: data.price,
          discountedPrice: effectivePrice,
          discountPercentage: data.discount_percentage ?? 0,
          shopSKU: `CU-${data.item_id}-${data.variant_id || '1'}`,
        },
      ];

  const defaultService = data.service || {
    returnOption: '7 Days Returns',
    returnOptionNote: 'Change of mind is not applicable as a Return Reason.',
    warrantyType: 'Brand Warranty',
    warrantyPeriod: '3 year',
    warrantyPolicyNote: 'No Warranty for Physical & Burn Damage',
  };

  const defaultSoldBy = data.soldBy || {
    soldShopName: data.shop_name || 'Orouwan',
    PositiveSellerRating: '94.66',
    shipOnTime: '100%',
    chatResponseRate: '100%',
  };

  const fullDescription = data.product_description || '';
  const brandNameVal = data.item_brand || 'No Brand';
  const categoryNameVal = data.item_category || '';
  const productUrlVal = data.product_url || (typeof window !== 'undefined' ? window.location.href : '');
  const videoUrlVal = data.video_url || '';

  const hasBrand = Boolean(data.item_brand && data.item_brand !== 'No Brand');

  const imageUrlVal = data.product_image_url || (data.images && data.images[0]) || '';

  const actualStock = data.stock_quantity ?? qty;

  // Build EE detail product object cleanly (without duplicate keys)
  const eeProduct: Record<string, any> = {
    id: numericId,
    name: data.item_name,
    price: data.price,
    quantity: actualStock,
  };
  if (categoryNameVal) eeProduct.category = categoryNameVal;
  if (data.item_variant) eeProduct.variant = data.item_variant;
  if (hasBrand) eeProduct.brand = data.item_brand;
  if (fullDescription) eeProduct.description = fullDescription;

  // ── 1. Clean GTM DataLayer Push (Enhanced Ecommerce format) ─────────
  pushToDataLayer({
    event: 'view_item',
    ecommerce: {
      currency,
      detail: {
        actionField: {
          list: imageUrlVal,
        },
        products: [eeProduct],
      },
    },
  });

  // ── 2. Direct Meta Pixel Fire (ViewContent with exact Title Case custom params) ──
  metaSingle(
    'ViewContent',
    {
      item_id: String(numericId),
      item_name: data.item_name,
      price: effectivePrice,
      quantity: 1,
      item_category: categoryNameVal,
      item_variant: data.item_variant,
    },
    effectivePrice,
    currency,
    {
      eventID: calculatedEventID,
      ...(hasBrand ? { "Brand Name": data.item_brand } : {}),
      "Category Name": categoryNameVal,
      "Discounted Price": effectivePrice,
      "Number of Reviews": data.number_of_reviews ?? 0,
      "Product Description": fullDescription,
      "Product ID": numericId,
      "Product Image URL": imageUrlVal,
      "Product Price": data.price,
      ...(data.product_rating && data.product_rating > 0 ? { "Product Rating": data.product_rating } : {}),
      "Product URL": productUrlVal,
      ...(numericSellerId ? { "Seller ID": numericSellerId } : {}),
      ...(data.seller_name ? { "Seller Name": data.seller_name } : {}),
      "Stock Quantity": actualStock,
      "Time Spent on Product Page": timeSpentVal,
      "Variant ID": numericVariantId,
      "Variant Name": data.item_variant || '',
      "Wishlist Status": data.wishlist_status ?? false,
    }
  );
}

export function trackAddToCart(data: {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  currency?: string;
  item_category?: string;
  item_brand?: string;
  item_variant?: string;
  discount?: number;
  coupon?: string;
  index?: number;
}): void {
  pushToDataLayer({
    event: 'add_to_cart',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.price * data.quantity,
      items: [
        {
          item_id: data.item_id,
          item_name: data.item_name,
          price: data.price,
          quantity: data.quantity,
          ...(data.item_brand && data.item_brand !== 'No Brand' ? { item_brand: data.item_brand } : {}),
          item_category: data.item_category,
          item_variant: data.item_variant,
          discount: data.discount || 0,
          coupon: data.coupon,
          index: data.index || 0,
        },
      ],
    },
  });
  metaSingle(
    'AddToCart',
    { item_id: data.item_id, item_name: data.item_name, price: data.price,
      quantity: data.quantity, item_category: data.item_category,
      item_variant: data.item_variant },
    data.price * data.quantity, data.currency || 'BDT'
  );
}

/**
 * Track when user views promotion banner
 * Required for: Promotion/campaign banner impressions
 */
export function trackViewPromotion(data: {
  promotion_id?: string;
  promotion_name?: string;
  creative_name?: string;
  creative_slot?: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    price: number;
    discount?: number;
    quantity?: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'view_promotion',
    ecommerce: {
      items: data.items?.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity || 1,
        ...(item.item_brand && item.item_brand !== 'No Brand' ? { item_brand: item.item_brand } : {}),
        item_category: item.item_category,
        item_variant: item.item_variant,
        discount: item.discount,
        promotion_id: data.promotion_id,
        promotion_name: data.promotion_name,
        creative_name: data.creative_name,
        creative_slot: data.creative_slot,
      })),
    },
  });
}

/**
 * Track when user clicks on promotion banner
 * Required for: Promotion/campaign banner clicks
 */
export function trackSelectPromotion(data: {
  promotion_id?: string;
  promotion_name?: string;
  creative_name?: string;
  creative_slot?: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    price: number;
    discount?: number;
    quantity?: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'select_promotion',
    ecommerce: {
      items: data.items?.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity || 1,
        ...(item.item_brand && item.item_brand !== 'No Brand' ? { item_brand: item.item_brand } : {}),
        item_category: item.item_category,
        item_variant: item.item_variant,
        discount: item.discount,
        promotion_id: data.promotion_id,
        promotion_name: data.promotion_name,
        creative_name: data.creative_name,
        creative_slot: data.creative_slot,
      })),
    },
  });
}

/**
 * Track when user adds item to wishlist
 * Required for: Wishlist functionality
 */
export function trackAddToWishlist(data: {
  item_id: string;
  item_name: string;
  price: number;
  currency?: string;
  item_category?: string;
  item_variant?: string;
  item_brand?: string;
  quantity?: number;
}): void {
  pushToDataLayer({
    event: 'add_to_wishlist',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.price,
      items: [
        {
          item_id: data.item_id,
          item_name: data.item_name,
          price: data.price,
          quantity: data.quantity || 1,
          ...(data.item_brand && data.item_brand !== 'No Brand' ? { item_brand: data.item_brand } : {}),
          item_category: data.item_category,
          item_variant: data.item_variant,
        },
      ],
    },
  });
  metaSingle(
    'AddToWishlist',
    { item_id: data.item_id, item_name: data.item_name, price: data.price,
      quantity: data.quantity || 1, item_category: data.item_category,
      item_variant: data.item_variant },
    data.price, data.currency || 'BDT'
  );
}

export function trackRemoveFromCart(data: {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  currency?: string;
  item_category?: string;
  item_variant?: string;
  item_brand?: string;
}): void {
  pushToDataLayer({
    event: 'remove_from_cart',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.price * data.quantity,
      items: [
        {
          item_id: data.item_id,
          item_name: data.item_name,
          price: data.price,
          quantity: data.quantity,
          ...(data.item_brand && data.item_brand !== 'No Brand' ? { item_brand: data.item_brand } : {}),
          item_category: data.item_category,
          item_variant: data.item_variant,
        },
      ],
    },
  });
}

export function trackPurchase(data: {
  transaction_id: string;
  value: number;
  currency?: string;
  tax?: number;
  shipping?: number;
  coupon?: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
    discount?: number;
    coupon?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'purchase',
    ecommerce: {
      transaction_id: data.transaction_id,
      value: data.value,
      currency: data.currency || 'BDT',
      tax: data.tax || 0,
      shipping: data.shipping || 0,
      coupon: data.coupon,
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity,
        ...(item.item_brand && item.item_brand !== 'No Brand' ? { item_brand: item.item_brand } : {}),
        item_category: item.item_category,
        item_variant: item.item_variant,
        discount: item.discount || 0,
        coupon: item.coupon,
      })),
    },
  });
  metaMulti(
    'Purchase',
    data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
      price: i.price, quantity: i.quantity, item_category: i.item_category,
      item_variant: i.item_variant })),
    data.value, data.currency || 'BDT',
    { order_id: data.transaction_id }
  );
}

/**
 * Track refund for cancelled/returned orders
 * Required for: Order cancellation or return processing
 * Full refund: Only transaction_id needed
 * Partial refund: Include value and items array
 */
export function trackRefund(data: {
  transaction_id: string;
  value?: number;
  currency?: string;
  tax?: number;
  shipping?: number;
  coupon?: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'refund',
    ecommerce: {
      currency: data.currency || 'BDT',
      transaction_id: data.transaction_id,
      ...(data.value !== undefined && { value: data.value }),
      tax: data.tax || 0,
      shipping: data.shipping || 0,
      coupon: data.coupon,
      ...(data.items && data.items.length > 0 && {
        items: data.items.map(item => ({
          item_id: item.item_id,
          item_name: item.item_name,
          price: item.price,
          quantity: item.quantity,
          ...(item.item_brand && item.item_brand !== 'No Brand' ? { item_brand: item.item_brand } : {}),
          item_category: item.item_category,
          item_variant: item.item_variant,
        })),
      }),
    },
  });
}

export function trackBeginCheckout(data: {
  value: number;
  currency?: string;
  coupon?: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
    discount?: number;
  }>;
}): void {
  pushToDataLayer({
    event: 'begin_checkout',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.value,
      coupon: data.coupon,
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity,
        ...(item.item_brand && item.item_brand !== 'No Brand' ? { item_brand: item.item_brand } : {}),
        item_category: item.item_category,
        item_variant: item.item_variant,
        discount: item.discount || 0,
      })),
    },
  });
  metaMulti(
    'InitiateCheckout',
    data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
      price: i.price, quantity: i.quantity, item_category: i.item_category,
      item_variant: i.item_variant })),
    data.value, data.currency || 'BDT'
  );
}

export function trackSearch(data: {
  search_term: string;
  results_count?: number;
}): void {
  pushToDataLayer({
    event: 'search',
    search_term: data.search_term,
    results_count: data.results_count,
    // Meta Pixel root-level params (search_term → content_name for Meta Search event)
    content_ids: [],
    content_type: 'product',
    content_name: data.search_term || '',
    content_category: '',
    content_variant: '',
  });
}

export function trackItemList(data: {
  item_list_id: string;
  item_list_name: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
    index: number;
  }>;
  currency?: string;
}): void {
  pushToDataLayer({
    event: 'view_item_list',
    ecommerce: {
      item_list_id: data.item_list_id,
      item_list_name: data.item_list_name,
      currency: data.currency || 'BDT',
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        item_brand: item.item_brand || 'Orouwan',
        item_category: item.item_category,
        item_variant: item.item_variant,
        index: item.index,
      })),
    },
    // Meta Pixel root-level params (list view — no standard fbq event, skip direct fire)
    ...(data.items.length > 0
      ? metaMulti(
          'ViewContent',
          data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
            price: i.price, item_category: i.item_category,
            item_variant: i.item_variant })),
          data.items.reduce((s, i) => s + i.price, 0),
          data.currency || 'BDT'
        )
      : {}),
    content_category: data.item_list_name || '',
  });
}

/**
 * Track when user selects an item from a list
 * Required for: Product click from collection/search/related
 */
export function trackSelectItem(data: {
  item_list_id: string;
  item_list_name: string;
  item_id: string;
  item_name: string;
  price: number;
  item_category?: string;
  item_variant?: string;
  item_brand?: string;
  index?: number;
  currency?: string;
}): void {
  pushToDataLayer({
    event: 'select_item',
    ecommerce: {
      item_list_id: data.item_list_id,
      item_list_name: data.item_list_name,
      items: [
        {
          item_id: data.item_id,
          item_name: data.item_name,
          price: data.price,
          item_brand: data.item_brand || 'Orouwan',
          item_category: data.item_category,
          item_variant: data.item_variant,
          index: data.index || 0,
        },
      ],
    },
    // Meta Pixel root-level params — also fires fbq('track','ViewContent',...) directly
    ...metaSingle(
      'ViewContent',
      { item_id: data.item_id, item_name: data.item_name, price: data.price,
        item_category: data.item_category, item_variant: data.item_variant },
      data.price, data.currency || 'BDT'
    ),
  });
}

/**
 * Track when user views their cart
 * Required for: Cart page view
 */
export function trackViewCart(data: {
  value: number;
  currency?: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
    discount?: number;
    coupon?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'view_cart',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.value,
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity,
        item_brand: item.item_brand || 'Orouwan',
        item_category: item.item_category,
        item_variant: item.item_variant,
        discount: item.discount || 0,
        coupon: item.coupon,
      })),
    },
    // Meta Pixel root-level params — also fires fbq('track','ViewContent',...) directly
    ...metaMulti(
      'ViewContent',
      data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
        price: i.price, quantity: i.quantity, item_category: i.item_category,
        item_variant: i.item_variant })),
      data.value, data.currency || 'BDT'
    ),
  });
}

/**
 * Track when user adds shipping information
 * Required for: Checkout step 1 (shipping)
 */
export function trackAddShippingInfo(data: {
  value: number;
  currency?: string;
  shipping_tier?: string;
  coupon?: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'add_shipping_info',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.value,
      shipping_tier: data.shipping_tier,
      coupon: data.coupon,
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity,
        item_brand: item.item_brand || 'Orouwan',
        item_category: item.item_category,
        item_variant: item.item_variant,
      })),
    },
    // Meta Pixel root-level params — also fires fbq('track','InitiateCheckout',...) directly
    ...metaMulti(
      'InitiateCheckout',
      data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
        price: i.price, quantity: i.quantity, item_category: i.item_category,
        item_variant: i.item_variant })),
      data.value, data.currency || 'BDT'
    ),
  });
}

/**
 * Track when user adds payment information
 * Required for: Checkout step 2 (payment)
 */
export function trackAddPaymentInfo(data: {
  value: number;
  currency?: string;
  payment_type?: string;
  coupon?: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_category?: string;
    item_variant?: string;
    item_brand?: string;
  }>;
}): void {
  pushToDataLayer({
    event: 'add_payment_info',
    ecommerce: {
      currency: data.currency || 'BDT',
      value: data.value,
      payment_type: data.payment_type,
      coupon: data.coupon,
      items: data.items.map(item => ({
        item_id: item.item_id,
        item_name: item.item_name,
        price: item.price,
        quantity: item.quantity,
        item_brand: item.item_brand || 'Orouwan',
        item_category: item.item_category,
        item_variant: item.item_variant,
      })),
    },
    // Meta Pixel root-level params — also fires fbq('track','InitiateCheckout',...) directly
    ...metaMulti(
      'InitiateCheckout',
      data.items.map(i => ({ item_id: i.item_id, item_name: i.item_name,
        price: i.price, quantity: i.quantity, item_category: i.item_category,
        item_variant: i.item_variant })),
      data.value, data.currency || 'BDT'
    ),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Breadcrumb Click Tracking
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Track breadcrumb navigation clicks
 * Fires both GA4 and Meta Pixel events for analytics
 */
export function trackBreadcrumbClick(breadcrumbPath: Array<{ label: string; url: string }>): void {
  if (typeof window === 'undefined') return;

  const pathString = breadcrumbPath.map(item => item.label).join(' > ');

  pushToDataLayer({
    event: 'breadcrumb_click',
    breadcrumb_path: pathString,
    breadcrumb_count: breadcrumbPath.length,
    // Include last breadcrumb as destination
    destination_label: breadcrumbPath[breadcrumbPath.length - 1]?.label || '',
    destination_url: breadcrumbPath[breadcrumbPath.length - 1]?.url || '',
  });
}
