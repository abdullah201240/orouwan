"use client";

import Image from "next/image";
import Price from "@/components/common/Price";

interface StickyATCBarProps {
  show: boolean;
  product: {
    name: string;
    price: string;
    originalPrice?: string;
    images: string[];
    sizes: string[];
    sizeStock: { [key: string]: number };
  };
  selectedSize: string | null;
  onSizeChange: (size: string | null) => void;
  onAction: () => void;
  isAdding?: boolean;
}

export default function StickyATCBar({
  show,
  product,
  selectedSize,
  onSizeChange,
  onAction,
  isAdding = false,
}: StickyATCBarProps) {
  if (!show) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-t border-zinc-200 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] transition-all duration-300 animate-in slide-in-from-bottom"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Left: Product info (desktop only) */}
        <div className="hidden md:flex items-center gap-3">
          {product.images?.[0] && (
            <div className="relative w-10 h-12 bg-zinc-100 overflow-hidden border border-zinc-200">
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
          )}
          <div>
            <p className="text-xs font-bold text-black line-clamp-1">{product.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Price amount={product.price} className="text-xs font-bold text-[#9A7B4D]" />
              {product.originalPrice && (
                <Price
                  amount={product.originalPrice}
                  className="text-xs text-zinc-400 line-through font-normal"
                />
              )}
              {selectedSize && (
                <span className="text-xs bg-zinc-100 text-zinc-600 px-1.5 py-0.5 font-bold uppercase tracking-wider">
                  Size: {selectedSize}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Size chips + action button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Size chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-xs font-bold tracking-[0.15em] uppercase text-zinc-400 shrink-0">
              Size
            </span>
            {product.sizes.map((size) => {
              const stock = product.sizeStock[size] || 0;
              const isOutOfStock = stock === 0;
              return (
                <button
                  key={`sticky-${size}`}
                  onClick={() => !isOutOfStock && onSizeChange(selectedSize === size ? null : size)}
                  disabled={isOutOfStock || isAdding}
                  aria-label={isOutOfStock ? `${size} - Out of Stock` : `Select size ${size}`}
                  aria-pressed={selectedSize === size}
                  className={`shrink-0 min-w-11 h-9 px-3 text-xs font-bold tracking-wide border transition-all duration-150 ${
                    isOutOfStock
                      ? "border-gray-200 text-gray-300 bg-gray-50 cursor-not-allowed line-through"
                      : selectedSize === size
                      ? "border-primary bg-primary text-white"
                      : "border-zinc-300 text-black"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {/* Action button */}
          <button
            onClick={onAction}
            disabled={isAdding}
            className={`h-11 px-8 text-xs font-bold tracking-[0.18em] uppercase transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 w-full sm:w-auto shrink-0 disabled:opacity-70 disabled:cursor-not-allowed ${
              !selectedSize ? "bg-zinc-900 text-white" : "bg-primary text-white"
            }`}
          >
            {isAdding ? "Adding..." : !selectedSize ? "Select a Size \u2191" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
