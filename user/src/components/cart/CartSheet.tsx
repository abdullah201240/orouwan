"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import Image from "next/image";
import Link from "next/link";
import { getProducts } from "@/services/products.service";
import { getDiscounts } from "@/services/discounts.service";
import { transformProductsToSingleCards } from "@/lib/product-transformers";
import type { PaginatedResponse, Product } from "@/types";
import CartTieredProgress from "@/components/cart/CartTieredProgress";
import Price from "@/components/common/Price";
import { trackRemoveFromCart } from "@/components/seo/DataLayer";

interface SmartRecommendationCard {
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
  discountName?: string;
}

export function CartSheet() {
  const {
    items,
    removeItem,
    updateQuantity,
    totalItems,
    totalPrice,
    discount,
    appliedDiscounts,
    finalPrice,
    isCartOpen,
    setCartOpen,
    isLoading,
    addItem,
  } = useCart();
  const router = useRouter();
  const [suggestions, setSuggestions] = useState<SmartRecommendationCard[]>([]);
  const [suggestionsError, setSuggestionsError] = useState(false);
  const [prevTotalItems, setPrevTotalItems] = useState(totalItems);
  const [animateCart, setAnimateCart] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Track whether suggestions have been loaded at least once this session
  const suggestionsLoadedRef = React.useRef(false);

  useEffect(() => {
    setMounted(true);
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768); // md breakpoint
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (totalItems > prevTotalItems) {
      setAnimateCart(true);
      const timer = setTimeout(() => setAnimateCart(false), 650);
      return () => clearTimeout(timer);
    }
    setPrevTotalItems(totalItems);
  }, [totalItems, prevTotalItems]);

  useEffect(() => {
    async function fetchSuggestions() {
      try {
        const [productsResponse, discountsData] = await Promise.all([
          getProducts({ status: "active", limit: 50 }),
          getDiscounts({ isActive: true }).catch(() => []),
        ]);
        const products = (productsResponse as PaginatedResponse<Product>).data || [];

        // 1. Exclude items already in the cart and products with no stock
        const cartProductIds = new Set(items.map(item => Number(item.productId)));
        const candidates = products.filter(p => {
          if (cartProductIds.has(Number(p.id))) return false;
          if (!p.variants || p.variants.length === 0) return false;
          return p.variants.some(v => v.inventory?.some(inv => inv.stock > 0));
        });

        // 2. Extract pattern/fabric design matching tokens from cart names
        const cartTokens = items
          .flatMap(item => item.productName.toLowerCase().split(/[\s\-\,\.\/]+/))
          .filter(token => token.length > 3 && !["bedsheet", "pillow", "cover", "cushion", "table", "runner", "decor", "cotton", "linen"].includes(token));

        // 3. Compute matching category rules
        const cartCategories = new Set(items.map(item => item.categoryName?.toLowerCase()).filter(Boolean));

        // Score candidates
        const scoredCandidates = candidates.map(product => {
          let score = 0;

          // Fabric / pattern match
          const productNameLower = product.name.toLowerCase();
          const tokenMatch = cartTokens.some(token => productNameLower.includes(token));
          if (tokenMatch) {
            score += 100;
          }

          // Category cross-sell rules
          const productCategoryLower = product.category?.name?.toLowerCase() || "";
          if (cartCategories.size > 0) {
            if (cartCategories.has("bedsheets") || cartCategories.has("bedsheet")) {
              if (productCategoryLower.includes("pillow") || productCategoryLower.includes("cushion") || productCategoryLower.includes("runner")) {
                score += 50;
              }
            } else if (productCategoryLower.includes("bedsheet")) {
              score += 50;
            }
          }

          // Priority for featured
          if (product.isFeatured) {
            score += 10;
          }

          return { product, score };
        });

        // Sort descending
        const sortedProducts = scoredCandidates
          .sort((a, b) => b.score - a.score)
          .map(item => item.product);

        const transformed = transformProductsToSingleCards(sortedProducts, undefined, discountsData).slice(0, 8);
        const suggestionsWithDiscountNames = transformed.map((card) => {
          const matchingProduct = sortedProducts.find(p => String(p.id) === String(card.variantId) || p.variants?.some(v => String(v.id) === String(card.variantId)));
          const categoryId = matchingProduct?.categoryId || matchingProduct?.category?.id;
          const productId = matchingProduct?.id;

          const tieredDiscount = discountsData.find(d => {
            if (d.type !== 'tiered' || !d.isActive) return false;
            if (d.applyToAll) return true;
            if (productId && d.products?.some((p: any) => String(p.id) === String(productId))) return true;
            if (categoryId && d.categories?.some((c: any) => String(c.id) === String(categoryId))) return true;
            return false;
          });

          let discountName = "ITEMS";
          if (tieredDiscount && tieredDiscount.name) {
            const name = tieredDiscount.name.trim();
            if (
              !name.toLowerCase().includes("tiered") &&
              !name.toLowerCase().includes("discount") &&
              !name.toLowerCase().includes("savings") &&
              !name.toLowerCase().includes("quantity") &&
              !name.toLowerCase().includes("offer") &&
              name.length <= 15
            ) {
              discountName = name.toUpperCase();
            }
          }

          return {
            ...card,
            discountName
          };
        });

        setSuggestions(suggestionsWithDiscountNames);
        setSuggestionsError(false);
      } catch (err) {
        console.error("Failed to load smart recommendations:", err);
        setSuggestionsError(true);
        setSuggestions([]);
      }
    }

    if (isCartOpen) {
      fetchSuggestions();
    }
  }, [isCartOpen, totalItems]);

  const cartVariantIds = new Set(items.map(item => String(item.variantId)));
  const cartSlugs = new Set(items.map(item => item.slug));

  const filteredSuggestions = suggestions.filter(card => {
    if (cartVariantIds.has(String(card.variantId))) return false;
    if (cartSlugs.has(card.slug)) return false;
    return true;
  });

  const hasSuggestions = filteredSuggestions.length > 0 && !suggestionsError;
  const showSplit = hasSuggestions && items.length > 0;

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetTrigger asChild>
        <button
          onClick={() => setCartOpen(true)}
          className={`group-hover:text-black hover:text-primary! transition-all relative py-4 flex items-center justify-center ${animateCart
              ? "animate-cart-bounce"
              : totalItems > 0 && !isCartOpen
                ? "animate-cart-pulse-loop"
                : ""
            }`}
          aria-label="Cart"
        >
          <ShoppingBag size={22} strokeWidth={1.5} />
          {totalItems > 0 && (
            <span
              className={`absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-primary text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-[0_1px_3px_rgba(0,0,0,0.1)] pointer-events-none ${animateCart ? "animate-badge-pop" : ""
                }`}
            >
              {totalItems}
            </span>
          )}
        </button>
      </SheetTrigger>

      <SheetContent
        side={mounted && isMobile ? "bottom" : "right"}
        className={`p-0 border-zinc-200 bg-white text-black flex transition-all duration-300 overflow-hidden ${
          mounted && isMobile
            ? "h-[82dvh]! max-h-[82dvh]! rounded-t-2xl w-full border-t flex-col"
            : showSplit
              ? "h-full w-full md:max-w-[800px] border-l flex-row"
              : "h-full w-full md:max-w-[420px] border-l flex-row"
        }`}
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center flex-1 p-6">
            <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col flex-1 h-full overflow-y-auto no-scrollbar bg-white">
            {/* Empty state message */}
            <div className="flex flex-col items-center justify-center pt-16 pb-10 px-6 gap-5 shrink-0">
              <div className="w-16 h-16 rounded-full bg-zinc-50 flex items-center justify-center">
                <ShoppingBag size={24} className="text-zinc-300" strokeWidth={1.5} />
              </div>
              <div className="text-center space-y-2">
                <p className="text-xs font-bold tracking-widest uppercase">
                  Your cart is empty
                </p>
                <p className="text-xs text-zinc-500 font-medium">
                  Looks like you haven&apos;t added anything yet.
                </p>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="w-full max-w-[200px] h-11 border border-primary text-primary text-xs font-bold tracking-widest uppercase hover:bg-primary/5 transition-all duration-200"
              >
                Start Shopping
              </button>
            </div>

            {/* Recommendations inside empty cart */}
            {hasSuggestions && (
              <div className="border-t border-zinc-100 bg-[#FAFAF8] px-4 py-6 flex-1">
                <p className="text-xs font-bold tracking-widest uppercase text-black mb-4">
                  You may also like
                </p>
                <div className="flex flex-col gap-4">
                  {filteredSuggestions.slice(0, 4).map((product) => (
                    <div key={product.variantId} className="flex gap-3 bg-white p-2.5 border border-zinc-100 rounded-sm">
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="relative shrink-0 block"
                        style={{ width: 64, height: 80 }}
                      >
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-zinc-100 flex items-center justify-center text-zinc-300">
                            <ShoppingBag size={18} strokeWidth={1.5} />
                          </div>
                        )}
                      </Link>

                      <div className="flex-1 flex flex-col min-w-0 justify-between">
                        <div>
                          <Link href={`/products/${product.slug}`} onClick={() => setCartOpen(false)}>
                            <h3 className="text-xs font-medium text-black leading-snug line-clamp-2 hover:text-zinc-500 transition-colors">
                              {product.name}
                            </h3>
                          </Link>
                          <div className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                            {product.discountedPrice ? (
                              <>
                                <Price amount={product.discountedPrice} className="text-red-600 font-bold" />
                                <Price amount={product.price} className="text-[10px] text-zinc-400 line-through font-normal" />
                              </>
                            ) : (
                              <Price amount={product.price} className="text-zinc-700 font-semibold" />
                            )}
                          </div>
                          {/* Tiered discount offer text */}
                          {product.tiers && product.tiers.length > 0 && (
                            <div className="mt-1 flex flex-col gap-0.5 leading-none">
                              {product.tiers.map((tier) => (
                                <span key={tier.min} className="text-[8.5px] font-bold text-[#9A7B4D] uppercase tracking-wider block">
                                  BUY {tier.min} {product.discountName || "ITEMS"} SAVE {tier.value}%
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Direct size selector + fallback CTA */}
                        {(() => {
                          const hasInStockSizes = product.sizes?.some(s => (product.sizeStock?.[s] || 0) > 0);
                          if (!product.soldOut && product.sizes && product.sizes.length > 0 && hasInStockSizes) {
                            return (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {product.sizes.map((size) => {
                                  const inStock = (product.sizeStock?.[size] || 0) > 0;
                                  if (!inStock) return null;
                                  return (
                                    <button
                                      key={size}
                                      onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        await addItem(product.variantId, 1, size);
                                      }}
                                      className="text-[8.5px] font-bold border border-primary/20 px-2 py-0.5 bg-white hover:bg-primary hover:text-white hover:border-primary transition-colors rounded-sm text-primary"
                                    >
                                      + {size}
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          }
                          return (
                            <Link
                              href={`/products/${product.slug}`}
                              onClick={() => setCartOpen(false)}
                              className="mt-2 inline-flex items-center gap-1 text-[8.5px] font-bold text-primary hover:underline underline-offset-2 transition-all"
                            >
                              View product →
                            </Link>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : mounted && isMobile ? (
          /* ══════════════════════════════════════════════════════════════
              MOBILE VIEW (Bottom Drawer layout - Pinned Header & Pinned Checkout Footer)
             ══════════════════════════════════════════════════════════════ */
          <>
            {/* Pinned Header (fixed top) */}
            <SheetHeader className="px-4 py-3 border-b border-zinc-100 flex flex-row items-center justify-between space-y-0 shrink-0 h-[53px] bg-white z-10">
              <SheetTitle className="text-xs font-bold tracking-widest uppercase">
                My Bag&nbsp;
                <span className="text-primary font-medium">({totalItems})</span>
              </SheetTitle>
            </SheetHeader>

            {/* Pinned Progress/Free-Shipping Bar */}
            <div className="px-4 py-2 bg-[#FAF9F6]/50 border-b border-zinc-100 shrink-0 z-10">
              <CartTieredProgress />
            </div>

            {/* Scrollable Center Area (Cart items + Recommendations) */}
            <div className="flex-1 overflow-y-auto no-scrollbar">
              {/* Items List */}
              <div className="px-4 py-3.5 space-y-3.5">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3 pb-3.5 border-b border-zinc-100 last:border-0">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="relative shrink-0 block"
                      style={{ width: 64, height: 80 }}
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-zinc-100 flex items-center justify-center text-zinc-300">
                          <ShoppingBag size={18} strokeWidth={1.5} />
                        </div>
                      )}
                    </Link>

                    <div className="flex-1 flex flex-col min-w-0">
                      <Link href={`/products/${item.slug}`} onClick={() => setCartOpen(false)}>
                        <h3 className="text-sm font-medium text-black leading-snug line-clamp-2">
                          {item.productName}
                        </h3>
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">Size: {item.size}</p>
                      <div className="mt-1 text-sm font-bold text-black">
                        <Price amount={item.price} />
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-zinc-200">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center"
                          >
                            <Minus size={11} strokeWidth={2} />
                          </button>
                          <span className="text-xs font-semibold w-6 text-center select-none">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center"
                          >
                            <Plus size={11} strokeWidth={2} />
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            trackRemoveFromCart({
                              item_id: String(item.variantId),
                              item_name: item.productName,
                              price: item.price,
                              quantity: item.quantity,
                              item_category: item.categoryName || (item.categoryId ? String(item.categoryId) : undefined),
                              item_variant: item.variantName ? `${item.variantName} / ${item.size}` : item.size,
                            });
                            removeItem(item.id);
                          }}
                          className="p-1.5"
                        >
                          <Trash2 size={13} strokeWidth={1.5} className="text-zinc-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Horizontal "You May Also Like" slider */}
              {hasSuggestions && (
                <div className="bg-white px-4 pt-4 pb-12 flex flex-col border-t border-zinc-100 mt-2">
                  <div className="mb-3">
                    <p className="text-xs font-bold tracking-widest uppercase text-black">
                      You may also like
                    </p>
                  </div>
                  <div className="flex gap-1 overflow-x-auto no-scrollbar pb-2">
                    {filteredSuggestions.map((product) => (
                      <div
                        key={product.variantId}
                        className="group shrink-0 w-[120px] flex flex-col justify-between"
                      >
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="block"
                        >
                          <div className="relative w-full aspect-[3/4] bg-zinc-100 overflow-hidden">
                            {product.image ? (
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                sizes="120px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-200">
                                <ShoppingBag size={14} strokeWidth={1.5} />
                              </div>
                            )}

                            {/* Discount tag on slider item */}
                            {!product.soldOut && product.discountedPrice && product.discountValue !== undefined && (
                              <div className="absolute top-1 left-1 bg-red-600 text-white text-[8px] px-1 py-0.5 font-bold uppercase shadow-sm">
                                Save {product.discountValue}{product.discountValue < 100 ? '%' : ''}
                              </div>
                            )}
                          </div>

                          <p className="mt-1.5 text-[9.5px] font-medium text-black line-clamp-1">
                            {product.name}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1 text-[9.5px] font-bold">
                            {product.discountedPrice ? (
                              <>
                                <Price amount={product.discountedPrice} className="text-red-600" />
                                <Price amount={product.price} className="text-[8.5px] text-zinc-400 line-through font-normal" />
                              </>
                            ) : (
                              <Price amount={product.price} className="text-zinc-600" />
                            )}
                          </div>
                          {/* Tiered discount offer text */}
                          {product.tiers && product.tiers.length > 0 && (
                            <div className="mt-1 flex flex-col gap-0.5 leading-none">
                              {product.tiers.map((tier) => (
                                <span key={tier.min} className="text-[7.5px] font-bold text-[#9A7B4D] uppercase tracking-wider block">
                                  BUY {tier.min} {product.discountName || "ITEMS"} SAVE {tier.value}%
                                </span>
                              ))}
                            </div>
                          )}
                        </Link>

                        {/* Direct size addition button + fallback CTA */}
                        {(() => {
                          const hasInStockSizes = product.sizes?.some(s => (product.sizeStock?.[s] || 0) > 0);
                          if (!product.soldOut && product.sizes && product.sizes.length > 0 && hasInStockSizes) {
                            return (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {product.sizes.map((size) => {
                                  const inStock = (product.sizeStock?.[size] || 0) > 0;
                                  if (!inStock) return null;
                                  return (
                                    <button
                                      key={size}
                                      onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        await addItem(product.variantId, 1, size);
                                      }}
                                      className="text-[8.5px] font-bold border border-primary/20 px-1 py-0.5 bg-white hover:bg-primary hover:text-white hover:border-primary transition-colors rounded-sm text-primary"
                                    >
                                      + {size}
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          }
                          return (
                            <Link
                              href={`/products/${product.slug}`}
                              onClick={() => setCartOpen(false)}
                              className="mt-1.5 inline-flex items-center gap-1 text-[8px] font-bold text-primary hover:underline underline-offset-2 transition-all"
                            >
                              View product →
                            </Link>
                          );
                        })()}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Totals & Checkout Actions Box (fixed bottom) */}
            <div className="shrink-0 border-t border-zinc-200 px-4 py-4 space-y-3 bg-white z-10 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
              <div className="space-y-1.5">
                {discount > 0 && (
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Subtotal</span>
                    <Price amount={totalPrice} />
                  </div>
                )}
                {discount > 0 && appliedDiscounts && appliedDiscounts.length > 0 && (
                  <div className="space-y-1">
                    {appliedDiscounts.map((d, index) => (
                      <div key={d.discountId || index} className="flex items-center justify-between text-green-600 text-xs">
                        <span>Discount {d.value ? `(${d.value}%)` : ""}</span>
                        <span className="font-semibold">- <Price amount={d.amount} /></span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between pt-1.5 border-t border-zinc-200/60">
                  <span className="text-xs font-bold uppercase tracking-wider text-black">Total</span>
                  <Price amount={finalPrice} className="text-base font-bold text-black" />
                </div>
              </div>

              <div className="flex flex-col gap-2 w-full">
                <button
                  onClick={() => {
                    setCartOpen(false);
                    router.push("/checkout");
                  }}
                  className="h-12 w-full bg-primary text-white text-sm font-bold tracking-widest uppercase hover:bg-primary/90 transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                >
                  Proceed to Checkout ({totalItems})
                </button>
                <button
                  onClick={() => setCartOpen(false)}
                  className="h-12 w-full border border-zinc-200 text-zinc-500 text-xs font-semibold tracking-widest uppercase hover:bg-zinc-50 hover:text-black transition-all duration-200"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </>
        ) : (
          /* ══════════════════════════════════════════════════════════════
              DESKTOP VIEW (Side-by-side separated layout)
             ══════════════════════════════════════════════════════════════ */
          <>
            {/* ══ LEFT PART — "Complete the Look" (Suggestions Panel) ══ */}
            {showSplit && (
              <aside className="hidden md:flex flex-col w-1/2 shrink-0 border-r border-zinc-100 bg-[#FAFAF8] overflow-hidden h-full">
                <div className="px-4 py-3 border-b border-zinc-100 flex flex-row items-center justify-between space-y-0 shrink-0 h-[53px] bg-white">
                  <p className="text-xs font-bold tracking-widest uppercase">
                    You may also like
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 bg-white">
                  <div className="grid grid-cols-2 gap-1.5 pb-4">
                    {filteredSuggestions.map((product) => (
                      <div
                        key={product.variantId}
                        className="group shrink-0 flex flex-col justify-between"
                      >
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="block"
                        >
                          <div className="relative w-full aspect-[3/4] bg-zinc-100 overflow-hidden">
                            {product.image ? (
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                sizes="(min-width: 640px) 180px, 120px"
                                className="object-cover group-hover:scale-[1.04] transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-200">
                                <ShoppingBag size={16} strokeWidth={1.5} />
                              </div>
                            )}

                            {!product.soldOut && product.discountedPrice && product.discountValue !== undefined && (
                              <div className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[9px] px-1.5 py-0.5 font-extrabold tracking-wider uppercase shadow-sm">
                                Save {product.discountValue}{product.discountValue < 100 ? '%' : ''}
                              </div>
                            )}
                          </div>

                          <div className="mt-2">
                            <p className="text-[12px] font-medium text-black leading-snug line-clamp-2 group-hover:text-zinc-500 transition-colors">
                              {product.name}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[12px] font-bold">
                              {product.discountedPrice ? (
                                <>
                                  <Price amount={product.discountedPrice} className="text-red-600" />
                                  <Price amount={product.price} className="text-[10px] text-zinc-400 line-through font-normal" />
                                </>
                              ) : (
                                <Price amount={product.price} className="text-zinc-700 font-semibold" />
                              )}
                            </div>
                            {/* Tiered discount offer text */}
                            {product.tiers && product.tiers.length > 0 && (
                              <div className="mt-1 flex flex-col gap-0.5 leading-none">
                                {product.tiers.map((tier) => (
                                  <span key={tier.min} className="text-[8.5px] font-bold text-[#9A7B4D] uppercase tracking-wider block">
                                    BUY {tier.min} {product.discountName || "ITEMS"} SAVE {tier.value}%
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </Link>

                        {/* Direct size selector + fallback CTA */}
                        {(() => {
                          const hasInStockSizes = product.sizes?.some(s => (product.sizeStock?.[s] || 0) > 0);
                          if (!product.soldOut && product.sizes && product.sizes.length > 0 && hasInStockSizes) {
                            return (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {product.sizes.map((size) => {
                                  const inStock = (product.sizeStock?.[size] || 0) > 0;
                                  if (!inStock) return null;
                                  return (
                                    <button
                                      key={size}
                                      onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        await addItem(product.variantId, 1, size);
                                      }}
                                      className="text-[9px] font-bold border border-primary/20 px-1.5 py-1 bg-white hover:bg-primary hover:text-white hover:border-primary transition-colors rounded-sm text-primary"
                                    >
                                      + {size}
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          }
                          return (
                            <Link
                              href={`/products/${product.slug}`}
                              onClick={() => setCartOpen(false)}
                              className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-primary hover:underline underline-offset-2 transition-all"
                            >
                              View product →
                            </Link>
                          );
                        })()}
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            )}

            {/* ══ RIGHT PART — Cart Details Panel ══ */}
            <div
              className={`${showSplit ? "md:w-1/2 w-full" : "w-full"
                } flex flex-col h-full bg-white overflow-hidden min-w-0`}
            >
              <SheetHeader className="px-4 py-3 border-b border-zinc-100 flex flex-row items-center justify-between space-y-0 shrink-0 h-[53px] bg-white">
                <SheetTitle className="text-xs font-bold tracking-widest uppercase">
                  My Bag&nbsp;
                  <span className="text-primary font-medium">({totalItems})</span>
                </SheetTitle>
              </SheetHeader>

              <div className="px-4 py-2 bg-[#FAF9F6]/50 border-b border-zinc-100 shrink-0">
                <CartTieredProgress />
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 no-scrollbar">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3 pb-3.5 border-b border-zinc-100 last:border-0">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="relative shrink-0 block group"
                      style={{ width: 64, height: 80 }}
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-zinc-100 flex items-center justify-center text-zinc-300">
                          <ShoppingBag size={18} strokeWidth={1.5} />
                        </div>
                      )}
                    </Link>

                    <div className="flex-1 flex flex-col min-w-0">
                      <Link href={`/products/${item.slug}`} onClick={() => setCartOpen(false)}>
                        <h3 className="text-sm font-medium text-black leading-snug line-clamp-2 hover:text-zinc-600 transition-colors">
                          {item.productName}
                        </h3>
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">Size: {item.size}</p>
                      <div className="mt-1 text-sm font-bold text-black">
                        <Price amount={item.price} />
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-zinc-200">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-zinc-100 transition-colors"
                          >
                            <Minus size={11} strokeWidth={2} />
                          </button>
                          <span className="text-xs font-semibold w-6 text-center select-none">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-zinc-100 transition-colors"
                          >
                            <Plus size={11} strokeWidth={2} />
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            trackRemoveFromCart({
                              item_id: String(item.variantId),
                              item_name: item.productName,
                              price: item.price,
                              quantity: item.quantity,
                              item_category: item.categoryName || (item.categoryId ? String(item.categoryId) : undefined),
                              item_variant: item.variantName ? `${item.variantName} / ${item.size}` : item.size,
                            });
                            removeItem(item.id);
                          }}
                          className="p-1.5 hover:bg-zinc-50 rounded transition-colors"
                        >
                          <Trash2 size={13} strokeWidth={1.5} className="text-zinc-400 hover:text-red-500 transition-colors" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="shrink-0 border-t border-zinc-200 px-4 py-3 space-y-3 bg-white">
                <div className="space-y-1.5">
                  {discount > 0 && (
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>Subtotal</span>
                      <Price amount={totalPrice} />
                    </div>
                  )}
                  {discount > 0 && appliedDiscounts && appliedDiscounts.length > 0 && (
                    <div className="space-y-1">
                      {appliedDiscounts.map((d, index) => (
                        <div key={d.discountId || index} className="flex items-center justify-between text-green-600 text-xs">
                          <span>Discount {d.value ? `(${d.value}%)` : ""}</span>
                          <span className="font-semibold">- <Price amount={d.amount} /></span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1.5 border-t border-zinc-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-black">Total</span>
                    <Price amount={finalPrice} className="text-base font-bold text-black" />
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full">
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      router.push("/checkout");
                    }}
                    className="h-12 w-full bg-primary text-white text-sm font-bold tracking-widest uppercase hover:bg-primary/90 transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                  >
                    Proceed to Checkout ({totalItems})
                  </button>
                  <button
                    onClick={() => setCartOpen(false)}
                    className="h-12 w-full border border-zinc-200 text-zinc-500 text-xs font-semibold tracking-widest uppercase hover:bg-zinc-50 hover:text-black transition-all duration-200"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
