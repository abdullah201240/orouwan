"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { getProductBySlug } from "@/services/products.service";
import { getDiscounts } from "@/services/discounts.service";
import {
  transformVariantToCardData,
  type ProductCardData,
} from "@/lib/product-transformers";
import type { Discount } from "@/types";
import Price from "@/components/common/Price";
import { useConsent } from "@/context/CookieConsentContext";

function ProductCard({ product }: { product: ProductCardData }) {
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
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#f4f4f4]">
              <svg className="w-12 h-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}

          {/* Hover image */}
          {product.hoverImage && (
            <Image
              src={product.hoverImage}
              alt={`${product.name} - hover`}
              fill
              className="object-cover transition-opacity duration-300 opacity-0 group-hover:opacity-100"
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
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
          <p className="mt-0.75 text-sm text-[#999]">
            {product.colors}{" "}
            {product.colors === 1 ? "color" : "colors available"}
          </p>
          
          {/* Tiered Discount Info - Simple Display */}
          {product.tiers && product.tiers.length > 0 && (
            <div className="mt-2 space-y-0.5">
              {product.tiers
                .sort((a, b) => a.min - b.min)
                .map((tier, index) => (
                  <div key={index} className="text-xs text-black">
                    <span className="font-medium">
                      Buy {tier.min}{index === product.tiers!.length - 1 && product.tiers!.length > 1 ? '+' : ''} {tier.min === 1 ? 'item' : 'items'} save up to {tier.value}% off
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </Link>
  );
}

export default function RecentlyViewed() {
  const { consent } = useConsent();
  const [recentlyViewed, setRecentlyViewed] = useState<ProductCardData[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);

  // Load recently viewed products and fetch discounts
  useEffect(() => {
    // Only load recently viewed if preferences consent granted
    if (!consent.preferences) return;

    async function loadRecentlyViewed() {
      // Fetch discounts first
      let activeDiscounts: Discount[] = [];
      try {
        const response = await getDiscounts({ isActive: true });
        if (response && response.length > 0) {
          activeDiscounts = response as Discount[];
          setDiscounts(activeDiscounts);
        }
      } catch (error) {
        // Error handled silently - discounts won't be applied
      }

      // Load recently viewed products
      const stored = localStorage.getItem("recentlyViewed");
      if (!stored) return;

      try {
        let parsed: unknown = [];
        try {
          parsed = JSON.parse(stored);
        } catch {
          // Corrupted localStorage data - clear and skip
          localStorage.removeItem("recentlyViewed");
          return;
        }

        const slugs: string[] = Array.isArray(parsed)
          ? parsed.filter((s) => typeof s === "string")
          : [];
        if (slugs.length === 0) return;

        // Fetch product details from API for each slug
        const cardData: ProductCardData[] = [];
        const validSlugs: string[] = []; // Track which slugs are still valid
        
        for (const slug of slugs.slice(0, 20)) {
          // Keep last 20
          try {
            const product = await getProductBySlug(slug);
            if (product && product.variants && product.variants.length > 0) {
              // Try to find the exact variant that was viewed
              const variants = product.variants;
              const viewedVariant =
                variants.find((v) => v.slug === slug) || variants[0];

              cardData.push(transformVariantToCardData(product, viewedVariant, undefined, activeDiscounts));
              validSlugs.push(slug); // Product still exists
            }
          } catch {
            // Product not found or error - skip it
          }
        }

        // Update localStorage to remove deleted products
        if (validSlugs.length !== slugs.length) {
          localStorage.setItem("recentlyViewed", JSON.stringify(validSlugs));
        }

        // Remove duplicates just in case
        const uniqueCards = cardData.filter(
          (card, index, self) =>
            index === self.findIndex((t) => t.variantId === card.variantId),
        );

        setRecentlyViewed(uniqueCards.slice(0, 8)); // Show max 8 cards
      } catch (error) {
        // Error handled silently - recently viewed won't show
      }
    }

    loadRecentlyViewed();
  }, [consent.preferences]); // Add consent.preferences as dependency

  // Don't render if no recently viewed products
  if (recentlyViewed.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-[#e5e5e5] pt-10 pb-16">
      <div className="w-full">
        {/* Heading */}
        <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-black mb-8 text-center">
          Recently Viewed
        </h2>

        {/* Product Grid */}
        <div className="px-0 py-6 grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8">
          {recentlyViewed.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
