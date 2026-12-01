"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { getProducts, getNewArrivals } from "@/services/products.service";
import { getDiscounts } from "@/services/discounts.service";
import {
  transformProductsToCardData,
  type ProductCardData,
} from "@/lib/product-transformers";
import type { Product, Discount } from "@/types";
import Price from "@/components/common/Price";

const TABS = ["Recommended", "Popular", "New Arrivals"];

function DynamicProductCard({ product }: { product: ProductCardData }) {
  return (
      <Link href={`/products/${product.slug}`} className="group block">
        {/* Image container */}
        <div className="relative aspect-3/4 overflow-hidden bg-[#f4f4f4]">
          {/* Sold out badge */}
          {product.soldOut && (
            <div className="absolute top-2.5 left-2.5 z-10 bg-white px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase text-black">
              Sold Out
            </div>
          )}

          {/* Discount badge */}
          {!product.soldOut && product.discountedPrice && product.discountValue && (
            <div className="absolute top-2.5 left-2.5 z-10 bg-red-600 px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase text-white shadow-sm">
              Save {product.discountValue}{product.discountValue < 100 ? '%' : ''}
            </div>
          )}

          {/* Main image */}
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              className="object-cover transition-opacity duration-300 group-hover:opacity-0"
              sizes="(max-width: 768px) 50vw, 25vw"
              quality={75}
              loading="lazy"
            />
          ) : (
            /* Fallback placeholder when no image */
            <div className="absolute inset-0 flex items-center justify-center bg-[#f4f4f4]">
              <div className="w-16 h-16 border-2 border-gray-300 rounded-lg" />
            </div>
          )}

          {/* Hover image */}
          {product.hoverImage && product.image && (
            <Image
              src={product.hoverImage}
              alt={`${product.name} - hover`}
              fill
              className="object-cover transition-opacity duration-300 opacity-0 group-hover:opacity-100"
              sizes="(max-width: 768px) 50vw, 25vw"
              quality={75}
              loading="lazy"
            />
          )}
        </div>

        {/* Product info */}
        <div className="mt-3 pl-2 pr-2">
          <p className="text-sm font-medium text-black leading-snug line-clamp-2">
            {product.name}
          </p>
          <div className="mt-1 text-sm font-semibold">
            {product.soldOut ? (
              <Price amount={product.price} className="text-[#999] line-through text-xs" />
            ) : product.discountedPrice ? (
              <>
                <Price amount={product.discountedPrice} className="text-red-600 font-bold tracking-tight" />
                <Price amount={product.price} className="text-xs text-zinc-400 line-through font-normal" />
              </>
            ) : (
              <Price amount={product.price} className="text-black" />
            )}
          </div>
          <p className="mt-0.75 text-sm text-[#666]">
            {product.colors}{" "}
            {product.colors === 1 ? "color" : "colors available"}
          </p>
          
          {/* Tiered Discount Info - Simple Display */}
          {product.tiers && product.tiers.length > 0 && (
            <div className="mt-2 space-y-0.5">
              {(() => {
                const sortedTiers = [...product.tiers!].sort((a, b) => a.min - b.min);
                const lastTierMin = sortedTiers[sortedTiers.length - 1]?.min;
                
                return sortedTiers.map((tier) => (
                  <div key={`tier-${tier.min}`} className="text-xs text-black">
                    <span className="font-medium">
                      Buy {tier.min}{tier.min === lastTierMin && sortedTiers.length > 1 ? '+' : ''} {tier.min === 1 ? 'item' : 'items'} save up to {tier.value}% off
                    </span>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </Link>
  );
}

export default function YouMayAlsoLike({
  initialProducts = [],
  initialDiscounts = [],
  currentProduct,
}: {
  initialProducts?: Product[];
  initialDiscounts?: Discount[];
  currentProduct?: {
    id: string;
    slug: string;
    categoryId?: string;
    collection?: string;
    name: string;
    price: string;
  };
}) {
  const [activeTab, setActiveTab] = useState(0);
  const [displayProducts, setDisplayProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [discounts, setDiscounts] = useState<Discount[]>(initialDiscounts);
  // Cache tab results so switching tabs doesn't re-fetch already-loaded data
  const tabCacheRef = React.useRef<Map<number, Product[]>>(new Map());

  // Fetch discounts once on mount
  useEffect(() => {
    if (initialDiscounts.length > 0) return;
    async function fetchDiscounts() {
      try {
        const activeDiscounts = await getDiscounts({ isActive: true });
        if (activeDiscounts && activeDiscounts.length > 0) {
          setDiscounts(activeDiscounts as Discount[]);
        }
      } catch {
        // Error handled silently - discounts won't be applied
      }
    }
    fetchDiscounts();
  }, [initialDiscounts]);

  useEffect(() => {
    async function fetchProducts() {
      // Exclude current product from initial items if using cached initialProducts
      if (activeTab === 0 && initialProducts.length > 0 && !tabCacheRef.current.has(0)) {
        const filtered = initialProducts.filter(
          (p) => p.slug !== currentProduct?.slug && String(p.id) !== String(currentProduct?.id)
        );
        setDisplayProducts(filtered);
        tabCacheRef.current.set(0, filtered);
        setLoading(false);
        return;
      }

      // Return cached data if already fetched this session
      const cached = tabCacheRef.current.get(activeTab);
      if (cached) {
        setDisplayProducts(cached);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let products: Product[] = [];

        if (activeTab === 0) {
          // Recommended — Intelligent category, design token, and price cross-sell matching
          const response = await getProducts({
            status: "active",
            limit: 50,
          });
          const allProducts = response.data || [];

          // Exclude current product
          const candidates = allProducts.filter(
            (p) => p.slug !== currentProduct?.slug && String(p.id) !== String(currentProduct?.id)
          );

          if (currentProduct) {
            const nameTokens = currentProduct.name.toLowerCase().split(/[\s\-\,\.\/]+/);
            const designTokens = nameTokens.filter(
              (t) =>
                t.length > 3 &&
                !["bedsheet", "pillow", "cover", "cushion", "table", "runner", "decor", "cotton", "linen"].includes(t)
            );
            const currentPrice = parseFloat(currentProduct.price) || 0;

            const scored = candidates.map((p) => {
              let score = 0;

              // 1. Category match gets 50 points
              const pCategoryId = p.categoryId || p.category?.id;
              if (String(pCategoryId) === String(currentProduct.categoryId)) {
                score += 50;
              }

              // 2. Design pattern tokens gets 100 points
              const lowerName = p.name.toLowerCase();
              if (designTokens.some((token) => lowerName.includes(token))) {
                score += 100;
              }

              // 3. Price similarity gets up to 30 points
              const pPrice = parseFloat(String(p.price)) || 0;
              const priceDiff = Math.abs(pPrice - currentPrice);
              if (currentPrice > 0) {
                const diffPct = priceDiff / currentPrice;
                score += Math.max(0, Math.round((1 - diffPct) * 30));
              }

              return { product: p, score };
            });

            products = scored
              .sort((a, b) => b.score - a.score)
              .map((item) => item.product)
              .slice(0, 12);
          } else {
            products = candidates.slice(0, 12);
          }
        } else if (activeTab === 1) {
          // Popular — sorted by number of variants (color options) as a proxy for popularity
          const response = await getProducts({
            status: "active",
            limit: 50,
            sortBy: "createdAt",
            sortOrder: "desc",
          });
          const allProducts = response.data || [];
          const candidates = allProducts.filter(
            (p) => p.slug !== currentProduct?.slug && String(p.id) !== String(currentProduct?.id)
          );
          products = candidates
            .sort(
              (a: Product, b: Product) =>
                (b.variants?.length || 0) - (a.variants?.length || 0),
            )
            .slice(0, 12);
        } else if (activeTab === 2) {
          // New Arrivals
          const response = await getNewArrivals(12);
          const allProducts = response.data || [];
          products = allProducts.filter(
            (p) => p.slug !== currentProduct?.slug && String(p.id) !== String(currentProduct?.id)
          );
        }

        tabCacheRef.current.set(activeTab, products);
        setDisplayProducts(products);
      } catch {
        // Primary fetch failed — try fallback
        try {
          const fallbackResponse = await getProducts({
            status: "active",
            limit: 12,
          });
          const candidates = (fallbackResponse.data || []).filter(
            (p: Product) => p.slug !== currentProduct?.slug && String(p.id) !== String(currentProduct?.id)
          );
          setDisplayProducts(candidates);
        } catch {
          setDisplayProducts([]);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [activeTab, currentProduct]);

  return (
    <section className="border-t border-[#e5e5e5] pt-0 pb-16">
      <div className="w-full">
        {/* Heading */}
        <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-black mb-6 mt-8 text-center">
          you may also like
        </h2>

        {/* Tabs */}
        <div className="flex items-center justify-center gap-6 mb-8">
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className={`text-sm font-semibold tracking-widest uppercase pb-1 transition-all duration-200 ${
                activeTab === i
                  ? "border-b border-black text-black"
                  : "text-[#666] hover:text-primary border-b border-transparent"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="px-0 py-6 grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8">
          {loading
            ? // Loading skeleton
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-3/4 bg-gray-200 mb-3" />
                  <div className="h-4 bg-gray-200 rounded mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              ))
            : transformProductsToCardData(displayProducts, undefined, discounts)
                .slice(0, 12)
                .map((card) => (
                  <DynamicProductCard key={card.variantId} product={card} />
                ))}
        </div>
      </div>
    </section>
  );
}
