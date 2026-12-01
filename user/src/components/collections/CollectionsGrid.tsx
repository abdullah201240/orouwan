"use client";

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
} from "lucide-react";
import { transformProductsToCardData, type ProductCardData } from "@/lib/product-transformers";
import Price from "@/components/common/Price";
import { trackSelectItem } from "@/components/seo/DataLayer";

interface CategoryData {
  id: string;
  name: string;
  slug: string;
}

interface DiscountData {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  applyToAll: boolean;
  tiers?: { min: number; value: number }[];
  products?: any[];
  categories?: any[];
}
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const ITEMS_PER_PAGE = 24;
const CLIENT_MAX_PAGES = 10; // Support up to 1000 products client-side

// Client-side helper to fetch ALL products with pagination
async function fetchAllProductsClient(params: {
  status: string;
  sortBy?: string;
  sortOrder?: string;
  categoryId?: string;
  daysAgo?: number;
}): Promise<any[]> {
  const { getProducts } = await import("@/services/products.service");

  const allProducts: any[] = [];

  for (let page = 1; page <= CLIENT_MAX_PAGES; page++) {
    const response = await getProducts({
      status: params.status as any,
      limit: 100,
      page,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder as any,
      categoryId: params.categoryId,
    });

    let filteredData = response.data;

    // If daysAgo is specified, filter products created within that time
    if (params.daysAgo) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - params.daysAgo);
      filteredData = response.data.filter((p: any) => {
        const createdDate = new Date(p.createdAt);
        return createdDate >= cutoffDate;
      });
    }

    allProducts.push(...filteredData);

    // Stop if we got less than 100 (no more products)
    if (response.data.length < 100) {
      break;
    }
  }

  return allProducts;
}

interface CollectionsGridProps {
  products: ProductCardData[];
  collectionSlug: string;
  categories?: CategoryData[];
  discounts?: DiscountData[];
  filterColors?: { name: string; hex: string }[];
  filterSizes?: string[];
  filterFabrics?: string[];
}

export default function CollectionsGrid({
  products: initialProducts,
  collectionSlug: initialSlug,
  categories = [],
  discounts = [],
  filterColors = [],
  filterSizes = [],
  filterFabrics = [],
}: CollectionsGridProps) {
  const router = useRouter();
  // No fallback - use only DB data or empty
  const sizes = filterSizes;
  const fabrics = filterFabrics;

  // Build dynamic filter pills from categories and discounts
  // Exclude first_order discounts from filter pills (they're only shown in promotions section)
  const filterPills = [
    { slug: "all", label: "All" },
    { slug: "new-arrivals", label: "New Arrivals" },
    ...categories.map((cat) => ({ slug: cat.slug, label: cat.name })),
    ...discounts
      .filter((disc) => disc.type !== "first_order")
      .map((disc) => ({ slug: `discount-${disc.id}`, label: disc.name, isDiscount: true })),
  ];

  // Client-side state for current collection and products
  const [activeFilter, setActiveFilter] = useState(initialSlug);
  const [products, setProducts] = useState(initialProducts);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  // Handle tab click with client-side data fetching
  const handleTabClick = async (slug: string) => {
    if (slug === activeFilter) return; // Already on this tab

    setIsLoading(true);
    setActiveFilter(slug);
    setPage(1); // Reset to first page

    try {
      let allProducts: any[];

      if (slug === "new-arrivals") {
        // Fetch ALL products from last 90 days
        allProducts = await fetchAllProductsClient({
          status: "active",
          sortBy: "createdAt",
          sortOrder: "desc",
          daysAgo: 90,
        });
      } else if (slug === "all") {
        // Fetch ALL products
        allProducts = await fetchAllProductsClient({
          status: "active",
          sortBy: "createdAt",
          sortOrder: "desc",
        });
      } else if (slug.startsWith("discount-")) {
        // Fetch ALL products and filter by discount eligibility
        const discountId = slug.replace("discount-", "");
        const discount = discounts.find(d => String(d.id) === discountId);
        
        if (discount) {
          allProducts = await fetchAllProductsClient({
            status: "active",
            sortBy: "createdAt",
            sortOrder: "desc",
          });
          
          // Filter products based on discount rules
          if (!discount.applyToAll) {
            const applicableProductIds = discount.products?.map(p => p.id) || [];
            const applicableCategoryIds = discount.categories?.map(c => c.id) || [];
            
            allProducts = allProducts.filter(product => {
              return applicableProductIds.includes(product.id) || 
                     applicableCategoryIds.includes(product.categoryId);
            });
          }
        } else {
          allProducts = [];
        }
      } else {
        // EFFICIENT FIX: Use categoryId parameter for server-side filtering
        const category = categories.find(c => c.slug === slug);
        if (category) {
          allProducts = await fetchAllProductsClient({
            status: "active",
            categoryId: category.id, // Server-side filtering!
            sortBy: "createdAt",
            sortOrder: "desc",
          });
        } else {
          allProducts = await fetchAllProductsClient({
            status: "active",
          });
        }
      }

      // Transform Product[] to ProductCardData[]
      const cardData = transformProductsToCardData(allProducts);
      setProducts(cardData);

      // Update URL without page reload
      router.push(`/collections/${slug}`, { scroll: false });
    } catch (error) {
      // Error handled silently - products remain unchanged
    } finally {
      setIsLoading(false);
    }
  };

  // Filter states
  const [sortBy, setSort] = useState<string>("");
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedFabrics, setSelectedFabrics] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState([0, 1000000]);

  const searchParams = useSearchParams();
  const pathname = usePathname();

  // ─── URL Sync Logic ──────────────────────────────────────────────────

  // 1. Initialize state from URL on mount
  useEffect(() => {
    const sort = searchParams.get("sort");
    if (sort) setSort(sort);

    const sizes = searchParams.get("sizes");
    if (sizes) setSelectedSizes(sizes.split(","));

    const fabrics = searchParams.get("fabrics");
    if (fabrics) setSelectedFabrics(fabrics.split(","));

    const colors = searchParams.get("colors");
    if (colors) setSelectedColors(colors.split(","));

    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    if (minPrice && maxPrice) setPriceRange([parseInt(minPrice), parseInt(maxPrice)]);

    const p = searchParams.get("page");
    if (p) setPage(parseInt(p));
  }, []); // Run once on mount

  // 2. Sync state to URL whenever filters change
  useEffect(() => {
    // Skip if it's the initial render to avoid overwriting URL params
    const params = new URLSearchParams();

    if (sortBy) params.set("sort", sortBy);
    if (selectedSizes.length > 0) params.set("sizes", selectedSizes.join(","));
    if (selectedFabrics.length > 0) params.set("fabrics", selectedFabrics.join(","));
    if (selectedColors.length > 0) params.set("colors", selectedColors.join(","));

    if (priceRange[0] !== 0 || priceRange[1] !== 1000000) {
      params.set("minPrice", priceRange[0].toString());
      params.set("maxPrice", priceRange[1].toString());
    }

    if (page > 1) params.set("page", page.toString());

    const queryString = params.toString();
    const newUrl = `${pathname}${queryString ? `?${queryString}` : ""}`;

    // Use replace to avoid polluting history with every filter adjustment
    router.replace(newUrl, { scroll: false });
  }, [sortBy, selectedSizes, selectedFabrics, selectedColors, priceRange, page, pathname, router]);

  // Collapsible sections
  const [openSections, setOpenSections] = useState({
    sort: true,
    size: true,
    fabric: true,
    colors: true,
    price: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Filter
  const filtered = useMemo(() => {
    let result = products;

    // Collection/category/discount filter
    if (activeFilter === "all" || activeFilter === initialSlug) {
      // Show all products, no filtering needed
    } else if (activeFilter === "new-arrivals") {
      // New arrivals already sorted by createdAt, no additional filter
    } else if (activeFilter.startsWith("discount-")) {
      // Discount filter - products already filtered in handleTabClick
    } else {
      // Filter by category slug
      result = result.filter((p) => p.category.includes(activeFilter));
    }

    // Size filter
    if (selectedSizes.length > 0) {
      result = result.filter(
        (p) => p.sizes && p.sizes.some((size) => selectedSizes.includes(size)),
      );
    }

    // Fabric filter
    if (selectedFabrics.length > 0) {
      result = result.filter(
        (p) => p.fabric && selectedFabrics.includes(p.fabric),
      );
    }

    // Color filter
    if (selectedColors.length > 0) {
      result = result.filter(
        (p) =>
          p.colorNames &&
          p.colorNames.some((color) =>
            selectedColors.some((selected) =>
              color.toLowerCase().includes(selected.toLowerCase()),
            ),
          ),
      );
    }

    // Price filter
    result = result.filter((p) => {
      return p.rawPrice >= priceRange[0] && p.rawPrice <= priceRange[1];
    });

    // Sort
    if (sortBy) {
      const arr = [...result];
      switch (sortBy) {
        case "price-asc":
          arr.sort(
            (a, b) => a.rawPrice - b.rawPrice,
          );
          break;
        case "price-desc":
          arr.sort(
            (a, b) => b.rawPrice - a.rawPrice,
          );
          break;
        case "newest":
          // Assuming newer products are later in the array
          arr.reverse();
          break;
        case "popular":
          // Keep original order for popular
          break;
      }
      result = arr;
    }

    return result;
  }, [
    products,
    activeFilter,
    selectedSizes,
    selectedFabrics,
    selectedColors,
    priceRange,
    sortBy,
  ]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );
  return (
    <div>
      {/* ── Category filter pills ─────────────────────────────────────── */}
      <div className="border-b border-[#ebebeb]">
        <div className="overflow-x-auto no-scrollbar px-4 md:px-8">
          <div className="flex items-center gap-0 min-w-max">
            {filterPills.map((pill) => {
              const isActive = activeFilter === pill.slug;
              return (
                <button
                  key={pill.slug}
                  ref={isActive ? (el) => {
                    if (el) {
                      el.scrollIntoView({
                        behavior: "smooth",
                        block: "nearest",
                        inline: "center",
                      });
                    }
                  } : undefined}
                  onClick={() => handleTabClick(pill.slug)}
                  className={`px-4 py-3 text-sm font-semibold tracking-[0.08em] whitespace-nowrap border-b-[1.5px] transition-all duration-150 cursor-pointer ${isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-[#888] hover:text-primary"
                    }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Grid header: count + sort ─────────────────────────────────── */}
      <div className="px-0 py-4 flex items-center justify-between border-b border-[#ebebeb] pl-4">
        <p className="text-sm text-[#888] tracking-[0.05em]">
          <span className="text-black font-semibold">{filtered.length}</span>{" "}
          products
        </p>

        <div className="flex items-center gap-3">
          {/* Loading indicator */}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-[#888]">
              <div className="w-4 h-4 border-2 border-[#ddd] border-t-black rounded-full animate-spin" />
              <span>Loading...</span>
            </div>
          )}

          {/* Filters button */}
          <button
            onClick={() => setFilterOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-black hover:text-primary transition-colors pr-4"
          >
            <SlidersHorizontal size={13} strokeWidth={2} />
            Filters
          </button>
        </div>
      </div>

      {/* ── Product grid ──────────────────────────────────────────────── */}
      {paginated.length === 0 ? (
        <div className="px-4 md:px-8 py-24 text-center">
           <p className="text-sm text-[#888]">No products found.</p>
        </div>
      ) : (
        <div className="px-0 py-6 grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8">
          {paginated.map((product) => (
            <ProductCard key={product.variantId} product={product} activeDiscounts={discounts} />
          ))}
        </div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pb-16 pt-4">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => {
                setPage(p);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`w-9 h-9 flex items-center justify-center text-xs font-semibold border transition-all duration-150 ${page === p
                  ? "bg-primary text-white border-primary"
                  : "border-[#ddd] text-black hover:border-primary"
                }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* ── Filter Sheet ──────────────────────────────────────────────── */}
      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent
          className="w-full sm:max-w-md bg-[#f5f5f5] border-l-0"
          side="right"
          showCloseButton={false}
        >
          <SheetHeader className="px-6 py-4 border-b border-[#e0e0e0]">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-xl font-semibold text-[#666]">
                FILTERS
              </SheetTitle>
              <button
                onClick={() => setFilterOpen(false)}
                className="p-1 hover:bg-[#e0e0e0] rounded transition-colors"
              >
                <X size={20} strokeWidth={1.5} className="text-[#999]" />
              </button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* Sort By */}
            <div>
              <button
                onClick={() => toggleSection("sort")}
                className="w-full flex items-center justify-between mb-3"
              >
                <h3 className="text-sm font-semibold text-black">Sort By</h3>
                {openSections.sort ? (
                  <ChevronUp size={16} className="text-[#999]" />
                ) : (
                  <ChevronDown size={16} className="text-[#999]" />
                )}
              </button>
              {openSections.sort && (
                <div className="space-y-2">
                  {[
                    { label: "Latest", value: "newest" },
                    { label: "Most Popular", value: "popular" },
                    { label: "Price: high to low", value: "price-desc" },
                    { label: "Price: low to high", value: "price-asc" },
                  ].map((option) => {
                    const sortByValue =
                      sortBy === option.value ? option.value : null;
                    return (
                      <label
                        key={option.value}
                        className="flex items-center gap-3 cursor-pointer group"
                      >
                        <div
                          className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-colors ${sortByValue
                              ? "bg-primary border-primary"
                              : "border-[#ccc] group-hover:border-primary"
                            }`}
                        >
                          {sortByValue && (
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="white"
                              strokeWidth="3"
                            >
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          )}
                        </div>
                        <input
                          type="radio"
                          name="sort"
                          className="hidden"
                          checked={sortByValue !== null}
                          onChange={() => {
                            setSort(option.value);
                            setPage(1);
                          }}
                        />
                        <span className="text-sm text-[#999] group-hover:text-[#666] transition-colors">
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Size */}
            <div>
              <button
                onClick={() => toggleSection("size")}
                className="w-full flex items-center justify-between mb-3"
              >
                <h3 className="text-sm font-semibold text-black">Size</h3>
                {openSections.size ? (
                  <ChevronUp size={16} className="text-[#999]" />
                ) : (
                  <ChevronDown size={16} className="text-[#999]" />
                )}
              </button>
              {openSections.size && (
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        setSelectedSizes((prev) =>
                          prev.includes(size)
                            ? prev.filter((s) => s !== size)
                            : [...prev, size],
                        );
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedSizes.includes(size)
                          ? "bg-primary text-white"
                          : "bg-white text-[#999] hover:bg-primary/10 hover:text-primary"
                        }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fabric Type */}
            <div>
              <button
                onClick={() => toggleSection("fabric")}
                className="w-full flex items-center justify-between mb-3"
              >
                <h3 className="text-sm font-semibold text-black">
                  Fabric Type
                </h3>
                {openSections.fabric ? (
                  <ChevronUp size={16} className="text-[#999]" />
                ) : (
                  <ChevronDown size={16} className="text-[#999]" />
                )}
              </button>
              {openSections.fabric && (
                <div className="flex flex-wrap gap-2">
                  {fabrics.map((fabric) => (
                    <button
                      key={fabric}
                      onClick={() => {
                        setSelectedFabrics((prev) =>
                          prev.includes(fabric)
                            ? prev.filter((f) => f !== fabric)
                            : [...prev, fabric],
                        );
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedFabrics.includes(fabric)
                          ? "bg-primary text-white"
                          : "bg-white text-[#999] hover:bg-primary/10 hover:text-primary"
                        }`}
                    >
                      {fabric}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Colors */}
            <div>
              <button
                onClick={() => toggleSection("colors")}
                className="w-full flex items-center justify-between mb-3"
              >
                <h3 className="text-sm font-semibold text-black">Colors</h3>
                {openSections.colors ? (
                  <ChevronUp size={16} className="text-[#999]" />
                ) : (
                  <ChevronDown size={16} className="text-[#999]" />
                )}
              </button>
              {openSections.colors && (
                <div className="flex flex-wrap gap-3">
                  {(filterColors.length > 0
                    ? filterColors
                    : [
                      { name: "Beige", hex: "#E8D5B7" },
                      { name: "Black", hex: "#000000" },
                      { name: "Blue", hex: "#1E5AD6" },
                      { name: "Brown", hex: "#8B5A2B" },
                      { name: "Burgundy", hex: "#8B2635" },
                      { name: "Grey", hex: "#808080" },
                      { name: "Green", hex: "#2E8B57" },
                      { name: "Off-White", hex: "#F5F5F5" },
                      { name: "Pink", hex: "#FFB6C1" },
                      { name: "Purple", hex: "#9B59B6" },
                      { name: "White", hex: "#FFFFFF" },
                    ]
                  ).map((colorOption) => (
                    <button
                      key={colorOption.name}
                      onClick={() => {
                        setSelectedColors((prev) =>
                          prev.includes(colorOption.name)
                            ? prev.filter((c) => c !== colorOption.name)
                            : [...prev, colorOption.name],
                        );
                        setPage(1);
                      }}
                      className="relative group"
                    >
                      <div
                        className={`w-10 h-10 rounded-full transition-all ${selectedColors.includes(colorOption.name)
                            ? "ring-2 ring-primary ring-offset-2"
                            : "hover:ring-2 hover:ring-primary hover:ring-offset-2"
                          }`}
                        style={{ backgroundColor: colorOption.hex }}
                      />
                      {colorOption.hex === "#FFFFFF" ||
                        colorOption.hex === "#F5F5F5" ? (
                        <div className="absolute inset-0 rounded-full border border-[#ddd]" />
                      ) : null}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price Range */}
            <div>
              <button
                onClick={() => toggleSection("price")}
                className="w-full flex items-center justify-between mb-3"
              >
                <h3 className="text-sm font-semibold text-black">Price</h3>
                {openSections.price ? (
                  <ChevronUp size={16} className="text-[#999]" />
                ) : (
                  <ChevronDown size={16} className="text-[#999]" />
                )}
              </button>
              {openSections.price && (
                <div className="px-2">
                  <style jsx>{`
                    .slider {
                      -webkit-appearance: none;
                      appearance: none;
                      width: 100%;
                      height: 4px;
                      background: transparent;
                      pointer-events: none;
                    }
                    
                    .slider::-webkit-slider-thumb {
                      -webkit-appearance: none;
                      appearance: none;
                      width: 18px;
                      height: 18px;
                      background: #000;
                      border-radius: 50%;
                      cursor: pointer;
                      pointer-events: auto;
                      border: 2px solid #fff;
                      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    }
                    
                    .slider::-moz-range-thumb {
                      width: 18px;
                      height: 18px;
                      background: #000;
                      border-radius: 50%;
                      cursor: pointer;
                      pointer-events: auto;
                      border: 2px solid #fff;
                      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    }
                    
                    .slider-track {
                      position: absolute;
                      height: 4px;
                      background: #000;
                      border-radius: 2px;
                      pointer-events: none;
                    }
                  `}</style>
                  <div className="relative h-12 flex items-center">
                    {/* Background track */}
                    <div className="absolute w-full h-1 bg-[#ddd] rounded-lg" />

                    {/* Active track (filled between min and max) */}
                    <div
                      className="slider-track"
                      style={{
                        left: `${(priceRange[0] / 1000000) * 100}%`,
                        width: `${((priceRange[1] - priceRange[0]) / 1000000) * 100}%`,
                      }}
                    />

                    <input
                      type="range"
                      min="0"
                      max="1000000"
                      step="100"
                      value={priceRange[0]}
                      onChange={(e) => {
                        const value = Math.min(parseInt(e.target.value), priceRange[1] - 100);
                        setPriceRange([value, priceRange[1]]);
                        setPage(1);
                      }}
                      className="slider absolute w-full"
                    />
                    <input
                      type="range"
                      min="0"
                      max="1000000"
                      step="100"
                      value={priceRange[1]}
                      onChange={(e) => {
                        const value = Math.max(parseInt(e.target.value), priceRange[0] + 100);
                        setPriceRange([priceRange[0], value]);
                        setPage(1);
                      }}
                      className="slider absolute w-full"
                    />
                  </div>
                  <div className="flex justify-between mt-3 text-xs text-[#999]">
                    <Price amount={priceRange[0]} />
                    <Price amount={priceRange[1]} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer with View Results button */}
          <div className="px-6 py-4 border-t border-[#e0e0e0] bg-[#f5f5f5]">
            <button
              onClick={() => {
                // Apply filters and close sheet
                setFilterOpen(false);
              }}
              className="w-full bg-primary text-white py-3.5 text-sm font-semibold tracking-wide hover:bg-primary/90 transition-colors"
            >
              VIEW RESULTS ({filtered.length})
            </button>
            <button
              onClick={() => {
                // Clear all filters
                setSelectedSizes([]);
                setSelectedFabrics([]);
                setSelectedColors([]);
                setPriceRange([0, 1000000]);
              }}
              className="w-full mt-2 bg-white text-primary border border-primary py-3.5 text-sm font-semibold tracking-wide hover:bg-primary/5 transition-colors"
            >
              CLEAR ALL
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────

function ProductCard({ product, activeDiscounts = [] }: { product: ProductCardData; activeDiscounts?: DiscountData[] }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Build array of all images for this product (filter out empty strings)
  const allImages = useMemo(() => {
    const images = product.images && product.images.length > 0
      ? product.images.filter(img => img) // Remove empty strings
      : [product.image, ...(product.hoverImage ? [product.hoverImage] : [])].filter(img => img);
    
    // Fallback to placeholder if no valid images
    return images.length > 0 ? images : ["/placeholder-product.svg"];
  }, [product.images, product.image, product.hoverImage]);

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  };

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(
      (prev) => (prev - 1 + allImages.length) % allImages.length,
    );
  };

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block"
      onClick={() => {
        // GA4: select_item — fires when user clicks a product card in a list
        trackSelectItem({
          item_id: product.variantId,
          item_name: product.name,
          price: product.rawPrice,
          item_category: product.category?.[0] || undefined,
          item_list_id: 'collections_grid',
          item_list_name: 'Collections Grid',
        });
      }}
    >
      {/* Image container */}
      <div className="relative aspect-3/4 overflow-hidden bg-[#f4f4f4]">
        {/* Sold out badge */}
        {product.soldOut && (
          <div className="absolute top-2.5 left-2.5 z-10 bg-white px-2.5 py-1 text-xs font-bold tracking-widest uppercase text-black">
            Sold Out
          </div>
        )}

        {/* Discount badge */}
        {!product.soldOut && product.discountedPrice && product.discountValue && (
          <div className="absolute top-2.5 left-2.5 z-10 bg-red-600 px-2.5 py-1 text-xs font-bold tracking-widest uppercase text-white shadow-sm">
            Save {product.discountValue}{product.discountValue < 100 ? '%' : ''}
          </div>
        )}

        {/* Current image */}
        {allImages[currentImageIndex] && (
          <Image
            src={allImages[currentImageIndex]}
            alt={product.name}
            fill
            className="object-cover transition-opacity duration-300"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />
        )}

        {/* Navigation arrows - shown on hover */}
        {allImages.length > 1 && (
          <>
            {/* Left arrow */}
            <button
              onClick={goPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center  opacity-0 group-hover:opacity-100 text-gray-500"
              aria-label="Previous image"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            {/* Right arrow */}
            <button
              onClick={goNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center  opacity-0 group-hover:opacity-100 text-gray-500"
              aria-label="Next image"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>

            {/* Image counter */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {allImages.map((img, idx) => (
                <div
                  key={`${product.variantId}-${idx}`}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${idx === currentImageIndex ? "bg-white" : "bg-white/50"
                    }`}
                />
              ))}
            </div>
          </>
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
        
        {/* Tiered Discount Info - Simple Display */}
        {product.tiers && product.tiers.length > 0 && (
          <div className="mt-2 space-y-0.5">
            {product.tiers
              .sort((a, b) => a.min - b.min)
              .map((tier) => (
                <div key={tier.min} className="text-xs text-zinc-600 font-medium">
                  Buy {tier.min}{tier.min === product.tiers![product.tiers!.length - 1].min && product.tiers!.length > 1 ? '+' : ''} save {tier.value}%
                </div>
              ))}
          </div>
        )}
        
        {/* FIX: Only show color count if more than 1 variant */}
        {product.colors > 1 && (
          <p className="mt-0.75 text-xs text-[#999]">
            {product.colors} colors available
          </p>
        )}
      </div>
    </Link>
  );
}
