"use client";

import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, User, Menu, X, ChevronRight } from "lucide-react";
import clsx from "clsx";
import TopBanner from "./TopBanner";
import Logo from "./Logo";
import { getNavigation } from "@/services/categories.service";
import { getSearchIndex } from "@/services/products.service";
import type {
  SearchIndexProduct,
  SearchIndexCategory,
} from "@/services/products.service";
import type { NavigationItem } from "@/types";

// Simple client-side search cache for instant O(1) Header search
let globalSearchIndex: {
  products: SearchIndexProduct[];
  categories: SearchIndexCategory[];
} | null = null;
let globalSearchIndexPromise: Promise<{
  products: SearchIndexProduct[];
  categories: SearchIndexCategory[];
}> | null = null;

const CartSheet = dynamic(
  () => import("../cart/CartSheet").then((mod) => ({ default: mod.CartSheet })),
  {
    ssr: false,
    loading: () => (
      <button
        className="group-hover:text-[#5C5C5C] hover:text-primary! transition-colors relative py-4"
        aria-label="Cart"
      >
        <div className="w-4.5 h-4.5" />
      </button>
    ),
  },
);

type SubmenuKey = "shop" | "collections" | null;

function MobileAccordion({
  label,
  isOpen,
  onToggle,
  children,
}: {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState<number>(0);

  // Update height when content changes or when opened
  useEffect(() => {
    if (contentRef.current && isOpen) {
      setContentHeight(contentRef.current.scrollHeight);
    }
  }, [isOpen, children]);

  return (
    <div className="border-b border-gray-100">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between px-5 py-4 text-left text-[14px] font-bold tracking-[0.12em] uppercase text-[#1a1a1a] transition-colors active:bg-gray-50"
      >
        {label}
        <ChevronRight
          size={16}
          strokeWidth={2}
          className={clsx(
            "shrink-0 text-gray-400 transition-transform duration-300 ease-in-out",
            isOpen && "rotate-90",
          )}
        />
      </button>

      {/* Animated accordion body */}
      <div
        ref={contentRef}
        className="overflow-hidden transition-all duration-350 ease-in-out bg-[#fafafa]"
        style={{
          maxHeight: isOpen ? `${contentHeight}px` : "0px",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Sub-section inside accordion ────────────────────────────────────────────

function SubSection({
  title,
  links,
}: {
  title?: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div className="px-5 py-3 border-b border-gray-100 last:border-0">
      {title && (
        <p className="mb-2 text-[10px] font-extrabold tracking-[0.2em] uppercase text-gray-400">
          {title}
        </p>
      )}
      <div className="flex flex-col">
        {links.map(({ label, href }) => (
          <Link
            key={label}
            href={href}
            className="py-1.75 text-[14px] font-medium text-[#333] transition-all duration-150 active:text-black active:pl-1"
          >
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─── Main Header ─────────────────────────────────────────────────────────────

export default function Header({
  forceSolid = false,
  initialNavigation = [],
}: {
  forceSolid?: boolean;
  initialNavigation?: NavigationItem[];
}) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [desktopSearchQuery, setDesktopSearchQuery] = useState("");
  const [mobileSearchQuery, setMobileSearchQuery] = useState("");
  const [openSubmenu, setOpenSubmenu] = useState<SubmenuKey>(null);
  const [scrolled, setScrolled] = useState(false);
  const [navigation, setNavigation] = useState<NavigationItem[]>(initialNavigation);
  const [searchIndexLoaded, setSearchIndexLoaded] = useState(false);

  // Prefetch search index for instant results
  const fetchIndex = useCallback(async () => {
    if (globalSearchIndex) {
      setSearchIndexLoaded(true);
      return;
    }
    if (!globalSearchIndexPromise) {
      globalSearchIndexPromise = getSearchIndex();
    }
    try {
      globalSearchIndex = await globalSearchIndexPromise;
      setSearchIndexLoaded(true);
    } catch {
      // Search index failed to load - search will be unavailable
      globalSearchIndex = { products: [], categories: [] };
      setSearchIndexLoaded(true);
    }
  }, []);

  useEffect(() => {
    // Only fetch when user opens mobile search to save initial load
    if (searchOpen) {
      fetchIndex();
    }
  }, [searchOpen, fetchIndex]);

  // Live filter function - computed during render with useMemo
  const liveResults = useMemo(() => {
    const query = desktopSearchQuery || mobileSearchQuery;
    if (!query.trim() || !globalSearchIndex) {
      return { products: [], categories: [] };
    }

    const searchTerm = query.toLowerCase().trim();
    const searchTerms = searchTerm.split(" ").filter(Boolean);

    const matchedCategories = globalSearchIndex.categories.filter((c) => {
      const matchString =
        `${c.name} ${c.slug} ${c.description || ""}`.toLowerCase();
      return searchTerms.every((term) => matchString.includes(term));
    });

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

    // Transform search index products to card data format
    const matchedVariants = sortedProducts.flatMap((p) =>
      p.variants?.map((v) => ({
        variantId: String(v.id),
        slug: v.slug,
        name: p.name,
        price: p.price,
        colors: p.variants?.length || 1,
        soldOut: false,
        category: [p.category?.slug || "all"],
        image: v.images?.[0]?.imageUrl || p.image || "",
        sizes: v.inventory?.map((i) => i.size) || [],
        sizeStock: {},
        fabric: p.fabric?.name,
        colorName: v.color?.name,
        colorNames: p.variants?.map((v) => v.color?.name).filter(Boolean) || [],
      })) || []
    );

    return {
      products: matchedVariants.slice(0, 4), // Show top 4 variants
      categories: isNewArrivalQuery ? [] : matchedCategories.slice(0, 3), // Show top 3 categories
    };
  }, [desktopSearchQuery, mobileSearchQuery, searchIndexLoaded]);

  useEffect(() => {
    const fetchNavigation = async () => {
      // If we already have initial navigation, we can skip the first fetch
      if (initialNavigation.length > 0 && navigation.length === 0) {
        setNavigation(initialNavigation);
        return;
      }
      
      // Still fetch in background to ensure it's up to date (stale-while-revalidate style)
      try {
        const data = await getNavigation();
        setNavigation(data);
      } catch (error) {
        // Error handled silently - navigation remains cached
      }
    };
    
    // Only fetch if we don't have initial navigation or it's been a while
    if (navigation.length === 0) {
      fetchNavigation();
    }

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchNavigation();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [initialNavigation, navigation.length]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll only when mobile menu or mobile search is open on < lg viewports
  useEffect(() => {
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 1024;
    if ((mobileMenuOpen || searchOpen) && isMobileViewport) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen, searchOpen]);

  const closeAll = () => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setOpenSubmenu(null);
  };

  const toggleSubmenu = (key: SubmenuKey) =>
    setOpenSubmenu((prev) => (prev === key ? null : key));

  const handleDesktopSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (desktopSearchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(desktopSearchQuery.trim())}`);
      setDesktopSearchQuery("");
    }
  };

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileSearchQuery.trim()) {
      setSearchOpen(false);
      router.push(`/search?q=${encodeURIComponent(mobileSearchQuery.trim())}`);
      setMobileSearchQuery("");
    }
  };

  return (
    <>
      <header
        className={clsx(
          "fixed top-0 w-full z-50 transition-all duration-300 group/header border-b border-solid",
          forceSolid || scrolled
            ? "bg-white text-black border-primary"
            : "bg-transparent hover:bg-white text-white hover:text-black border-transparent hover:border-primary",
        )}
      >
        {/* ── Top Banner ── */}
        <div
          className={clsx(
            "transition-all duration-300 ease-in-out overflow-hidden",
            scrolled
              ? "max-h-0 opacity-0 pointer-events-none"
              : "max-h-20 opacity-100",
          )}
        >
          <TopBanner />
        </div>

        {/* ── Main bar ── */}
        <div
          className={clsx(
            "px-4 md:px-8 transition-all duration-300 group",
            scrolled ? "mt-0" : "-mt-2",
            forceSolid || scrolled ? "text-black" : "text-white",
          )}
        >
          <div className="flex items-center justify-between h-14 md:h-16">
            {/* ── Mobile: Hamburger (left) ── */}
            <div className="flex-1 lg:hidden">
              <button
                className="p-2 -ml-2 transition-transform active:scale-90"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={24} strokeWidth={1.5} />
              </button>
            </div>

            {/* ── Desktop: Left nav links ── */}
            <nav className="hidden lg:flex flex-1 items-stretch space-x-8">
              {/* SHOP mega menu */}
              <div className="group/shop flex items-center">
                <Link
                  href="/collections/all"
                  className="text-[12px] font-medium tracking-widest group-hover:text-black hover:text-primary! transition-colors py-4"
                >
                  SHOP
                </Link>
                <div className="absolute top-full left-0 w-full bg-white opacity-0 invisible group-hover/shop:opacity-100 group-hover/shop:visible transition-all duration-300 flex border-t border-gray-100 cursor-auto">
                  <div className="px-8 py-10 flex gap-32 w-full overflow-x-auto">
                    <div className="flex flex-col space-y-4 min-w-40">
                      <span className="text-[12px] font-bold tracking-widest uppercase text-black mb-1">
                        SHOP ALL
                      </span>
                      <Link
                        href="/collections/all"
                        className="text-[14px] font-semibold text-black hover:text-gray-600 transition-colors"
                      >
                        All Products
                      </Link>
                      <Link
                        href="/collections/new-arrivals"
                        className="text-[14px] font-semibold text-black hover:text-gray-600 transition-colors"
                      >
                        New Arrivals
                      </Link>
                    </div>

                    {navigation.map((category) => (
                      <div
                        key={category.id}
                        className="flex flex-col space-y-3 min-w-40"
                      >
                        <Link
                          href={`/collections/${category.slug}`}
                          className="text-[12px] font-bold tracking-widest uppercase text-black mb-2 hover:text-gray-600 transition-colors"
                        >
                          {category.name}
                        </Link>
                        {category.subcategories.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/collections/${sub.slug}`}
                            className="text-[14px] text-[#8C8C8C] hover:text-black transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* COLLECTIONS mega menu */}
              <div className="group/collections flex items-center">
                <Link
                  href="/collections/all"
                  className="text-[12px] font-medium tracking-widest group-hover:text-black hover:text-primary! transition-colors py-4"
                >
                  COLLECTIONS
                </Link>
                <div className="absolute top-full left-0 w-full bg-white opacity-0 invisible group-hover/collections:opacity-100 group-hover/collections:visible transition-all duration-300 flex border-t border-gray-100 cursor-auto">
                  <div className="px-8 py-10 flex gap-12 w-full overflow-x-auto">
                    {navigation.map((category) => (
                      <Link
                        key={category.id}
                        href={`/collections/${category.slug}`}
                        className="group/cat relative aspect-square w-48 overflow-hidden bg-gray-100"
                      >
                        {category.image && (
                          <Image
                            src={category.image}
                            alt={category.name}
                            fill
                            className="object-cover transition-transform duration-500 group-hover/cat:scale-110"
                            sizes="192px"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <span className="text-white font-bold tracking-widest text-[12px] uppercase">
                            {category.name}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </nav>

            {/* ── Logo (center) ── */}
            <Link
              href="/"
              className="logo-hover-group relative h-10 md:h-12 w-47.25 md:w-56.75 transition-opacity shrink-0"
            >
              <Logo className="w-full h-full" />
            </Link>

            {/* ── Right icons ── */}
            <div className="flex flex-1 items-stretch justify-end space-x-2 md:space-x-6">
              {/* Account – desktop only */}
              <div className="hidden md:flex items-center">
                <Link
                  href="/profile"
                  className="group-hover:text-black hover:text-primary! transition-colors py-4"
                  aria-label="Account"
                >
                  <User size={22} strokeWidth={1.5} />
                </Link>
              </div>

              {/* Search – desktop dropdown / mobile overlay trigger */}
              <div
                className="group/search flex items-center"
                onMouseEnter={fetchIndex}
                onFocus={fetchIndex}
              >
                <button
                  className="group-hover:text-black hover:text-primary! transition-colors py-4 lg:py-4 p-2 active:scale-90"
                  aria-label="Search"
                  onClick={() => {
                    fetchIndex();
                    if (typeof window !== "undefined" && window.innerWidth < 1024) {
                      setSearchOpen(true);
                    }
                  }}
                >
                  <Search size={22} strokeWidth={1.5} />
                </button>

                {/* Desktop search dropdown */}
                <div className="hidden lg:flex absolute top-full left-0 w-full bg-white opacity-0 invisible group-hover/search:opacity-100 group-hover/search:visible group-focus-within/search:opacity-100 group-focus-within/search:visible transition-all duration-300 border-t border-gray-100 cursor-auto">
                  <div className="px-8 py-12 w-full flex flex-col items-center">
                    <form
                      onSubmit={handleDesktopSearch}
                      className="w-full max-w-4xl relative mb-8"
                    >
                      <Search
                        size={22}
                        className="absolute left-0 top-1/2 -translate-y-1/2 text-black"
                        strokeWidth={1.5}
                      />
                      <input
                        type="text"
                        value={desktopSearchQuery}
                        onChange={(e) => setDesktopSearchQuery(e.target.value)}
                        placeholder="WHAT ARE YOU LOOKING FOR?"
                        className="w-full pl-10 pr-40 py-3 bg-transparent border-b-2 border-gray-200 focus:border-black text-[15px] font-medium tracking-widest outline-none transition-colors text-black placeholder:text-gray-400 placeholder:font-medium uppercase"
                      />
                      <button
                        type="submit"
                        className="absolute right-0 top-1/2 -translate-y-1/2 text-[11px] text-gray-400 tracking-widest font-bold hover:text-black transition-colors"
                      >
                        PRESS ENTER TO SEARCH
                      </button>
                    </form>

                    <div className="w-full max-w-4xl text-left">
                      {desktopSearchQuery.trim() ? (
                        <div className="w-full bg-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] rounded-xl border border-gray-100 p-6 flex flex-col md:flex-row gap-8">
                          {/* Instant Categories */}
                          {liveResults.categories.length > 0 && (
                            <div className="w-full md:w-1/3">
                              <h3 className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-400 mb-4">
                                Categories
                              </h3>
                              <div className="flex flex-col gap-2">
                                {liveResults.categories.map((cat) => (
                                  <Link
                                    key={cat.id}
                                    href={`/collections/${cat.slug}`}
                                    onClick={closeAll}
                                    className="text-[14px] font-medium text-black hover:text-gray-500 transition-colors flex items-center gap-2"
                                  >
                                    <Search
                                      size={14}
                                      className="text-gray-300"
                                    />
                                    {cat.name}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Instant Products */}
                          {liveResults.products.length > 0 ? (
                            <div className="w-full md:flex-1">
                              <h3 className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-400 mb-4">
                                Products
                              </h3>
                              <div className="grid grid-cols-2 gap-4">
                                {liveResults.products.map((variant) => (
                                  <Link
                                    key={variant.variantId}
                                    href={`/products/${variant.slug}`}
                                    onClick={closeAll}
                                    className="flex items-center gap-4 group/item hover:bg-gray-50 p-2 rounded-lg transition-colors"
                                  >
                                    {variant.image ? (
                                      <Image
                                        src={variant.image}
                                        alt={variant.name}
                                        width={48}
                                        height={64}
                                        className="object-cover rounded-md"
                                      />
                                    ) : (
                                      <div className="w-12 h-16 bg-gray-100 rounded-md" />
                                    )}
                                    <div className="flex flex-col">
                                      <span className="text-[13px] font-bold text-black group-hover/item:text-gray-600 line-clamp-1">
                                        {variant.name}
                                      </span>
                                      <span className="text-[12px] font-medium text-gray-500 mt-1">
                                        {variant.price}
                                      </span>
                                    </div>
                                  </Link>
                                ))}
                              </div>
                              <button
                                onClick={(e) => handleDesktopSearch(e)}
                                className="mt-6 text-[12px] font-bold tracking-widest text-black hover:text-gray-500 uppercase border-b border-black pb-1 transition-colors"
                              >
                                View All Results
                              </button>
                            </div>
                          ) : (
                            <div className="w-full py-8 flex flex-col items-center justify-center text-center">
                              <p className="text-[14px] font-medium text-gray-400">
                                No matching products found for &quot;
                                {desktopSearchQuery}&quot;
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <p className="text-[12px] font-extrabold tracking-[0.2em] uppercase text-gray-400 mb-4 text-center">
                            Popular searches
                          </p>
                          <div className="flex flex-wrap justify-center gap-3">
                            {/* Dynamically generate popular searches from real database categories plus standard ones */}
                            {Array.from(
                              new Set([
                                "New Arrivals",
                                ...navigation.slice(0, 5).map((n) => n.name),
                              ]),
                            ).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => {
                                  setDesktopSearchQuery(tag);
                                  setSearchOpen(false);
                                  router.push(
                                    `/search?q=${encodeURIComponent(tag)}`,
                                  );
                                }}
                                className="px-4 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-100 rounded-full text-[13px] font-semibold text-[#555] tracking-[0.06em] transition-all hover:text-black"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cart */}
              <div className="flex items-center">
                <CartSheet />
              </div>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════
          MOBILE MENU OVERLAY
          Slides in from the left with spring easing
      ════════════════════════════════════════════════════════ */}

        {/* Backdrop */}
        <div
          className={clsx(
            "lg:hidden fixed inset-0 z-59 bg-black/40 backdrop-blur-[2px] transition-opacity duration-400",
            mobileMenuOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none",
          )}
          onClick={closeAll}
          aria-hidden="true"
        />

        {/* Drawer */}
        <div
          className={clsx(
            "lg:hidden fixed inset-y-0 left-0 z-60 w-[88vw] max-w-90 bg-white flex flex-col",
            "transition-transform duration-500 ease-in-out",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
            <Link
              href="/"
              className="logo-hover-group relative h-8 w-37.75"
              onClick={closeAll}
            >
              <Logo className="w-full h-full" />
            </Link>
            <button
              onClick={closeAll}
              aria-label="Close menu"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-black transition-colors active:bg-gray-200 active:scale-90"
            >
              <X size={15} strokeWidth={2} />
            </button>
          </div>

          {/* Scrollable body */}
          <nav className="flex-1 overflow-y-auto overscroll-contain">
            {/* SHOP accordion */}
            <MobileAccordion
              label="Shop"
              isOpen={openSubmenu === "shop"}
              onToggle={() => toggleSubmenu("shop")}
            >
              <SubSection
                title="Featured"
                links={[
                  { label: "All Products", href: "/collections/all" },
                  { label: "New Arrivals", href: "/collections/new-arrivals" },
                ]}
              />
              {navigation.map((category) => (
                <SubSection
                  key={category.id}
                  title={category.name}
                  links={[
                    {
                      label: `All ${category.name}`,
                      href: `/collections/${category.slug}`,
                    },
                    ...category.subcategories.map((sub) => ({
                      label: sub.name,
                      href: `/collections/${sub.slug}`,
                    })),
                  ]}
                />
              ))}
            </MobileAccordion>

            {/* COLLECTIONS accordion */}
            <MobileAccordion
              label="Collections"
              isOpen={openSubmenu === "collections"}
              onToggle={() => toggleSubmenu("collections")}
            >
              <SubSection
                links={[
                  { label: "All Collections", href: "/collections/all" },
                  ...navigation.map((category) => ({
                    label: category.name,
                    href: `/collections/${category.slug}`,
                  })),
                ]}
              />
            </MobileAccordion>

          </nav>

          {/* Footer actions */}
          <div className="flex gap-3 px-4 py-4 border-t border-gray-100 shrink-0">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 rounded-lg text-[14px] font-bold tracking-widest uppercase text-[#333] transition-colors active:bg-gray-50 active:scale-[0.97]"
            >
              <Search size={14} strokeWidth={1.5} />
              Search
            </button>
            <Link
              href="/profile"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 rounded-lg text-[14px] font-bold tracking-widest uppercase text-[#333] transition-colors active:bg-gray-50 active:scale-[0.97]"
            >
              <User size={14} strokeWidth={1.5} />
              Account
            </Link>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════
          MOBILE SEARCH OVERLAY
          Slides down from top
      ════════════════════════════════════════════════════════ */}
        <div
          className={clsx(
            "lg:hidden fixed inset-0 z-70 bg-white flex flex-col",
            "transition-transform duration-350 ease-in-out",
            searchOpen ? "translate-y-0" : "-translate-y-full",
          )}
        >
          {/* Search bar */}
          <form
            onSubmit={handleMobileSearch}
            className="flex items-center gap-3 px-4 py-3 border-b border-gray-100"
          >
            <Search
              size={16}
              strokeWidth={1.5}
              className="text-gray-400 shrink-0"
            />
            <input
              type="text"
              value={mobileSearchQuery}
              onChange={(e) => setMobileSearchQuery(e.target.value)}
              placeholder="WHAT ARE YOU LOOKING FOR?"
              autoFocus={searchOpen}
              className="flex-1 bg-transparent outline-none text-[14px] font-medium tracking-widest text-black placeholder:text-gray-400 placeholder:text-[14px] uppercase"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 transition-colors active:bg-gray-200 shrink-0"
              aria-label="Close search"
            >
              <X size={13} strokeWidth={2} />
            </button>
          </form>

          {/* Live Search Results or Popular tags */}
          <div className="px-4 pt-5 pb-6 overflow-y-auto flex-1">
            {mobileSearchQuery.trim() ? (
              <div className="flex flex-col gap-8">
                {/* Instant Categories */}
                {liveResults.categories.length > 0 && (
                  <div>
                    <h3 className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-400 mb-4">
                      Categories
                    </h3>
                    <div className="flex flex-col gap-3">
                      {liveResults.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/collections/${cat.slug}`}
                          onClick={closeAll}
                          className="text-[14px] font-medium text-black flex items-center gap-3"
                        >
                          <Search size={14} className="text-gray-300" />
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Instant Products */}
                {liveResults.products.length > 0 ? (
                  <div>
                    <h3 className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-400 mb-4">
                      Products
                    </h3>
                    <div className="flex flex-col gap-4">
                      {liveResults.products.map((variant) => (
                        <Link
                          key={variant.variantId}
                          href={`/products/${variant.slug}`}
                          onClick={closeAll}
                          className="flex items-center gap-4"
                        >
                          {variant.image ? (
                            <Image
                              src={variant.image}
                              alt={variant.name}
                              width={56}
                              height={72}
                              className="object-cover rounded-md"
                            />
                          ) : (
                            <div className="w-14 h-18 bg-gray-100 rounded-md" />
                          )}
                          <div className="flex flex-col">
                            <span className="text-[13px] font-bold text-black line-clamp-1 mb-0.5">
                              {variant.name}
                            </span>
                            <span className="text-[12px] font-medium text-gray-500">
                              {variant.price}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <button
                      onClick={(e) => handleMobileSearch(e)}
                      className="mt-6 w-full py-3 bg-primary text-white text-[12px] font-bold tracking-widest uppercase rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      View All Results
                    </button>
                  </div>
                ) : (
                  <div className="py-8 flex flex-col items-center justify-center text-center">
                    <p className="text-[14px] font-medium text-gray-400">
                      No matching products found
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="text-[12px] font-extrabold tracking-[0.2em] uppercase text-gray-400 mb-3">
                  Popular searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {/* Dynamically generate popular searches from real database categories plus standard ones */}
                  {Array.from(
                    new Set([
                      "New Arrivals",
                      ...navigation.slice(0, 5).map((n) => n.name),
                    ]),
                  ).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => {
                        setMobileSearchQuery(tag);
                        setSearchOpen(false);
                        router.push(`/search?q=${encodeURIComponent(tag)}`);
                      }}
                      className="px-3 py-1.5 bg-gray-100 rounded-full text-[12px] font-semibold text-[#555] tracking-[0.06em] transition-colors active:bg-gray-200"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
