"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Layers } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import {getSearchIndex } from "@/services/products.service";
import type {
  SearchIndexProduct,
  SearchIndexCategory,
} from "@/services/products.service";
import { transformProductsToCardData } from "@/lib/product-transformers";
import type { Product, Discount } from "@/types";
import Link from "next/link";
import { trackSearch } from "@/components/seo/DataLayer";

// Simple client-side search cache
let globalSearchIndex: {
  products: SearchIndexProduct[];
  categories: SearchIndexCategory[];
} | null = null;
let globalSearchIndexPromise: Promise<{
  products: SearchIndexProduct[];
  categories: SearchIndexCategory[];
}> | null = null;

export default function SearchClient({
  initialDiscounts = [],
}: {
  initialDiscounts?: Discount[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);

  // Synchronize local state query when the URL search parameter changes
  useEffect(() => {
    const urlQuery = searchParams.get("q") || "";
    setQuery(urlQuery);
  }, [searchParams]);
  
  // Update document title
  useEffect(() => {
    if (query.trim()) {
      document.title = `Search Results for '${query}' | Orouwan`;
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', `Search results for ${query} at Orouwan - Premium home decor brand`);
      }
    }
  }, [query]);
  
  // Derive results from query and search index using useMemo to avoid setState in effects
  const results = useMemo(() => {
    if (!query.trim() || !globalSearchIndex) {
      return { products: [], categories: [] };
    }

    const searchTerm = query.toLowerCase().trim();
    const searchTerms = searchTerm.split(" ").filter(Boolean);

    // O(N) client-side filtering (virtually O(1) perceived latency)

    // 1. Filter Categories
    const matchedCategories = globalSearchIndex.categories.filter((c) => {
      const matchString =
        `${c.name} ${c.slug} ${c.description || ""}`.toLowerCase();
      return searchTerms.every((term) => matchString.includes(term));
    });

    // 2. Filter Products and their specific variants based on the search terms
    const isNewArrivalQuery = searchTerm === "new arrivals" || searchTerm === "new arrival";

    const matchedProductsRaw = globalSearchIndex.products
      .map((p) => {
        if (isNewArrivalQuery) {
          return p;
        }

        const subcategory = p.subcategory || "";
        const productId = String(p.id || "");
        const baseProductMatchString = `${p.name} ${p.slug} ${productId} ${p.categoryName || ""} ${p.category?.name || ""} ${subcategory} ${p.fabric?.name || ""} ${p.description || ""}`.toLowerCase();

        // Filter the variants of this product to only those that match the search terms
        const matchedVariants = p.variants?.filter((v) => {
          const colorName = v.color?.name || "";
          const sizes = v.inventory?.map((i) => i.size).join(" ") || "";
          const skus = v.inventory?.flatMap((i) => [i.sku, i.baseSku]).filter(Boolean).join(" ") || "";
          const variantId = String(v.id || "");
          
          const variantMatchString = `${baseProductMatchString} ${colorName} ${sizes} ${skus} ${variantId}`.toLowerCase();
          return searchTerms.every((term) => variantMatchString.includes(term));
        }) || [];

        if (matchedVariants.length === 0) {
          return null;
        }

        return {
          ...p,
          variants: matchedVariants,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const sortedProducts = isNewArrivalQuery
      ? [...matchedProductsRaw].sort((a, b) => Number(b.id) - Number(a.id))
      : matchedProductsRaw;

    const cardData = transformProductsToCardData(
      sortedProducts as unknown as Product[],
      initialDiscounts as unknown as Parameters<typeof transformProductsToCardData>[1],
    );
    return { products: cardData, categories: isNewArrivalQuery ? [] : matchedCategories };
  }, [query, loading, initialDiscounts]);

  // Pre-fetch search index immediately when component mounts
  useEffect(() => {
    async function fetchIndex() {
      if (globalSearchIndex) {
        setLoading(false);
        return;
      }

      if (!globalSearchIndexPromise) {
        globalSearchIndexPromise = getSearchIndex();
      }

      try {
        globalSearchIndex = await globalSearchIndexPromise;
      } catch (err) {
        globalSearchIndexPromise = null;
        console.error("[Search Debug] Failed to fetch search index:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchIndex();
  }, []);

  // Track search event when results are available
  useEffect(() => {
    if (query.trim() && !loading && globalSearchIndex) {
      trackSearch({
        search_term: query,
        results_count: results.products.length + results.categories.length,
      });
    }
  }, [query, loading, results.products.length, results.categories.length]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
          Search
        </h1>

        <form onSubmit={handleSearch} className="relative max-w-2xl">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for products, categories, colors..."
            className="w-full pl-12 pr-4 py-4 border-2 border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors"
            autoFocus
          />
        </form>
      </div>

      {query.trim() ? (
        <>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
            </div>
          ) : (
            <p className="text-sm text-zinc-600 mb-6">
              Found {results.products.length} products and{" "}
              {results.categories.length} categories for &quot;{query}&quot;
            </p>
          )}

          {/* Categories Matches */}
          {!loading && results.categories.length > 0 && (
            <div className="mb-10">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">
                Categories
              </h2>
              <div className="flex flex-wrap gap-3">
                {results.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/collections/${cat.slug}`}
                    className="flex items-center gap-2 px-4 py-2 border border-zinc-200 hover:border-black hover:bg-zinc-50 transition-colors"
                  >
                    <Layers size={16} className="text-zinc-400" />
                    <span className="text-sm font-semibold">{cat.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Products Matches */}
          {!loading && results.products.length > 0 && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">
                Products
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8">
                {results.products.map((product) => (
                  <ProductCard
                    key={product.variantId}
                    id={product.slug}
                    variantId={product.variantId}
                    name={product.name}
                    price={product.price}
                    image={product.image}
                    hoverImage={product.hoverImage}
                    colors={product.colors}
                    soldOut={product.soldOut}
                    sizes={product.sizes}
                    sizeStock={product.sizeStock}
                  />
                ))}
              </div>
            </div>
          )}

          {!loading &&
            results.products.length === 0 &&
            results.categories.length === 0 && (
              <div className="text-center py-16">
                <p className="text-lg text-zinc-600 mb-2">No results found</p>
                <p className="text-sm text-zinc-500">
                  Try adjusting your search terms or browse our collections
                </p>
              </div>
            )}
        </>
      ) : (
        <div className="text-center py-16">
          <p className="text-lg text-zinc-600 mb-2">
            Enter a search term to find products
          </p>
          <p className="text-sm text-zinc-500">
            Search by product name, category, fabric, or color
          </p>
        </div>
      )}
    </>
  );
}
