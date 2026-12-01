"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useCart } from "@/lib/cart-context";
import { useRouter } from "next/navigation";
import createDOMPurify from "dompurify";
import { trackAddToCart } from "@/components/seo/DataLayer";
import { getSizeChartByCategory, getSizeChartById, type SizeChart } from "@/services/sizes.service";
import TieredDiscountProgress from "@/components/product/TieredDiscountProgress";

// Sub-components
import ProductHeader from "@/components/product/ProductHeader";
import ProductColorSelector from "@/components/product/ProductColorSelector";
import ProductSizeSelector from "@/components/product/ProductSizeSelector";
import ProductActions from "@/components/product/ProductActions";
import ProductTrustBadges from "@/components/product/ProductTrustBadges";
import ProductShortDescription from "@/components/product/ProductShortDescription";
import ProductInfoSheets from "@/components/product/ProductInfoSheets";
import ProductSizeGuide from "@/components/product/ProductSizeGuide";
import StickyATCBar from "@/components/product/StickyATCBar";

// ─── Types ────────────────────────────────────────────────────────────────────

interface VariantData {
  slug: string;
  colorName?: string;
  colorHex?: string;
  colorNames?: string[];
  images?: string[];
}

interface Tier {
  min: number;
  value: number;
}

interface Discount {
  id: string;
  name: string;
  type: string;
  code?: string | null;
  value?: number;
  valueType?: string;
  isActive: boolean;
  applyToAll: boolean;
  tiers?: Tier[];
  products?: any[];
  categories?: any[];
}

interface ProductInfoProps {
  product: {
    id?: string;
    productId?: string;
    variantId: string;
    slug: string;
    name: string;
    price: string;
    shortDescription: string;
    longDescription: string;
    description: string;
    colors: number;
    sizes: string[];
    sizeStock: { [key: string]: number };
    sizeSku?: { [key: string]: string };
    details: string[];
    care?: string;
    shipping: {
      insideDhaka: string;
      outsideDhaka: string;
      details?: string;
    };
    images: string[];
    colorName?: string;
    categoryId?: string;
    collection?: string;
    sizeChartId?: string;
    sizeChart?: any;
    soldOut: boolean;
  };
  variants?: VariantData[];
  discounts?: Discount[];
}

import { cleanDescription } from "@/lib/clean-description";

function buildSanitize() {
  const DOMPurify = typeof window !== "undefined" ? createDOMPurify(window) : null;
  return (html: string) => (DOMPurify ? DOMPurify.sanitize(html) : html);
}

// ─── Orchestrator ─────────────────────────────────────────────────────────────

export default function ProductInfo({
  product,
  variants = [],
  discounts = [],
}: ProductInfoProps) {
  const firstAvailableSize = product.sizes.find((s) => (product.sizeStock[s] || 0) > 0) ?? null;

  // Shared state
  const [selectedSize, setSelectedSize] = useState<string | null>(firstAvailableSize);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [highlightSizes, setHighlightSizes] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"description" | "details" | "care" | "shipping" | null>(null);
  const [sizeChart, setSizeChart] = useState<SizeChart | null>(null);
  const [showSticky, setShowSticky] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Refs
  const sizeRef = useRef<HTMLDivElement>(null);
  const mainAtcRef = useRef<HTMLDivElement>(null);

  const { addItem, setCartOpen } = useCart();
  const router = useRouter();
  const sanitize = useMemo(() => buildSanitize(), []);

  // ── Derived discount values ──────────────────────────────────────────────────

  const applicableTieredDiscounts = discounts.filter((discount) => {
    if (discount.type !== "tiered" || !discount.isActive) return false;
    if (discount.applyToAll) return true;
    const numProductId = Number(product.id || product.productId);
    if (numProductId && discount.products?.some((p) => Number(p.id) === numProductId)) return true;
    if (product.categoryId && discount.categories?.some((c) => Number(c.id) === Number(product.categoryId))) return true;
    return false;
  });

  const hasTieredDiscount = applicableTieredDiscounts.length > 0;
  const tieredDiscount = applicableTieredDiscounts[0];

  const applicablePriceDiscounts = discounts.filter((discount) => {
    if (!discount.isActive) return false;
    if (discount.type === "tiered" || discount.type === "cart_total") return false;
    if (discount.type === "first_order") return false;
    if (discount.code) return false;
    if (discount.applyToAll) return true;
    const numProductId = Number(product.id || product.productId);
    if (numProductId && discount.products?.some((p) => Number(p.id) === numProductId)) return true;
    if (product.categoryId && discount.categories?.some((c) => Number(c.id) === Number(product.categoryId))) return true;
    return false;
  });

  const originalPrice = parseFloat(product.price);
  let discountedPrice = originalPrice;
  let discountPercentage = 0;
  let hasPriceDiscount = false;

  if (applicablePriceDiscounts.length > 0) {
    const d = applicablePriceDiscounts[0];
    if (d.value) {
      hasPriceDiscount = true;
      if (d.valueType === "fixed") {
        discountedPrice = Math.max(0, originalPrice - d.value);
        discountPercentage = ((originalPrice - discountedPrice) / originalPrice) * 100;
      } else {
        discountPercentage = d.value;
        discountedPrice = Math.max(0, originalPrice * (1 - discountPercentage / 100));
      }
    }
  }

  // ── Effects ──────────────────────────────────────────────────────────────────

  // Eagerly load size chart — product API returns only {id,name,slug}, so we always fetch full data
  useEffect(() => {
    async function loadSizeChart() {
      try {
        // Prefer fetching by explicit sizeChartId from the product
        const chartId = product.sizeChartId || product.sizeChart?.id;
        if (chartId) {
          const res = await getSizeChartById(String(chartId));
          if (res && res.sizes && res.sizes.length > 0) { setSizeChart(res); return; }
        }
        // Fallback: lookup by category
        if (product.categoryId) {
          const res = await getSizeChartByCategory(String(product.categoryId));
          if (res && res.sizes && res.sizes.length > 0) { setSizeChart(res); return; }
        }
        setSizeChart(null);
      } catch (err) {
        console.warn("Failed to load size chart:", err);
        setSizeChart(null);
      }
    }
    loadSizeChart();
  }, [product.sizeChartId, product.sizeChart?.id, product.categoryId]);

  // Sticky ATC scroll listener
  useEffect(() => {
    const handleScroll = () => {
      if (!mainAtcRef.current) return;
      setShowSticky(mainAtcRef.current.getBoundingClientRect().bottom < 0);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleAddToCart = async () => {
    if (!selectedSize) return;
    // Guard against zero-stock size (e.g. when sticky bar is used)
    if ((product.sizeStock[selectedSize] || 0) === 0) return;
    if (isAdding) return;
    setIsAdding(true);
    try {
      trackAddToCart({
        item_id: String(product.variantId),
        item_name: product.name,
        price: discountedPrice,
        quantity: 1,
        item_category: product.collection,
        item_variant: product.colorName
          ? `${product.colorName} / ${selectedSize}`
          : selectedSize,
      });
      await addItem(product.variantId, 1, selectedSize);
      // Cart drawer is opened by addItem on success
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!selectedSize) return;
    if ((product.sizeStock[selectedSize] || 0) === 0) return;
    if (isAdding) return;
    setIsAdding(true);
    try {
      trackAddToCart({
        item_id: String(product.variantId),
        item_name: product.name,
        price: discountedPrice,
        quantity: 1,
        item_category: product.collection,
        item_variant: product.colorName
          ? `${product.colorName} / ${selectedSize}`
          : selectedSize,
      });
      const buyNowItem = {
        id: Number(product.variantId),
        variantId: Number(product.variantId),
        productId: Number(product.id || 0),
        quantity: 1,
        price: discountedPrice,
        size: selectedSize,
        image: product.images[0] || "",
        slug: product.slug,
        productName: product.name,
        variantName: product.colorName || "",
        categoryId: product.categoryId || "",
        categoryName: product.collection || "",
      };
      // Primary storage for fast single-item checkout
      sessionStorage.setItem("buyNowCheckout", JSON.stringify(buyNowItem));
      // Backup item in cart state so checkout fallback never opens empty
      await addItem(product.variantId, 1, selectedSize);
      router.push("/checkout");
    } finally {
      setIsAdding(false);
    }
  };

  const handleColorChange = (slug: string) => router.push(`/products/${slug}`);

  const handleMobileATCTap = () => {
    if (!selectedSize || (product.sizeStock[selectedSize] || 0) === 0) {
      setHighlightSizes(true);
      setTimeout(() => setHighlightSizes(false), 1500);
      return;
    }
    handleAddToCart();
  };


  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col pb-4">
      {/* Name, Price */}
      <ProductHeader
        name={product.name}
        id={product.id || product.productId}
        price={product.price}
        discountedPrice={discountedPrice}
        originalPrice={originalPrice}
        discountPercentage={discountPercentage}
        hasPriceDiscount={hasPriceDiscount}
      />

      {/* Tiered Discount Progress */}
      {hasTieredDiscount && tieredDiscount?.tiers && tieredDiscount.tiers.length > 0 && (
        <TieredDiscountProgress
          variantId={product.variantId}
          tiers={tieredDiscount.tiers}
          discountName={tieredDiscount.name}
        />
      )}

      {/* Divider */}
      <div className="mt-6 border-t border-[#e5e5e5]" />

      {/* Color Selector */}
      <ProductColorSelector
        variants={variants}
        currentSlug={product.slug}
        colorName={product.colorName}
        colorCount={product.colors}
        onColorChange={handleColorChange}
      />

      {/* Size Selector */}
      <ProductSizeSelector
        sizes={product.sizes}
        sizeStock={product.sizeStock}
        sizeChart={sizeChart}
        selectedSize={selectedSize}
        highlightSizes={highlightSizes}
        onSizeChange={setSelectedSize}
        onOpenSizeGuide={() => setSizeGuideOpen(true)}
        sizeRef={sizeRef as React.RefObject<HTMLDivElement>}
      />

      {/* Add to Cart / Buy Now */}
      <ProductActions
        selectedSize={selectedSize}
        soldOut={product.soldOut}
        sizeStock={product.sizeStock}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        mainAtcRef={mainAtcRef as React.RefObject<HTMLDivElement>}
        isAdding={isAdding}
      />

      {/* Trust Badges */}
      <ProductTrustBadges soldOut={product.soldOut} />

      {/* Short Description */}
      <ProductShortDescription
        shortDescription={product.shortDescription}
        sanitize={sanitize}
        cleanDescription={cleanDescription}
      />

      {/* Info Sheet Triggers + Slide-out Drawers */}
      <ProductInfoSheets
        activeSheet={activeSheet}
        onClose={() => setActiveSheet(null)}
        onSetSheet={setActiveSheet}
        product={product}
        sanitize={sanitize}
        cleanDescription={cleanDescription}
      />

      {/* Size Guide Sheet */}
      <ProductSizeGuide
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
        sizeChart={sizeChart}
      />

      {/* Sticky ATC Bar */}
      <StickyATCBar
        show={showSticky}
        product={{
          name: product.name,
          price: hasPriceDiscount ? String(discountedPrice) : product.price,
          originalPrice: hasPriceDiscount ? product.price : undefined,
          images: product.images,
          sizes: product.sizes,
          sizeStock: product.sizeStock,
        }}
        selectedSize={selectedSize}
        onSizeChange={setSelectedSize}
        onAction={handleMobileATCTap}
        isAdding={isAdding}
      />
    </div>
  );
}
