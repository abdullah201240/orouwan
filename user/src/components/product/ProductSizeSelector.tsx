"use client";

import { RefObject } from "react";
import clsx from "clsx";
import type { SizeChart } from "@/services/sizes.service";

interface ProductSizeSelectorProps {
  sizes: string[];
  sizeStock: { [key: string]: number };
  sizeChart: SizeChart | null;
  selectedSize: string | null;
  highlightSizes: boolean;
  onSizeChange: (size: string | null) => void;
  onOpenSizeGuide: () => void;
  sizeRef: RefObject<HTMLDivElement>;
}

function getInlineDimension(sizeChart: SizeChart | null, sizeName: string): string | null {
  if (!sizeChart || !sizeChart.sizes) return null;
  const sizeRow = sizeChart.sizes.find(
    (s) => s.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
  );
  if (!sizeRow) return null;

  const values: string[] = [];
  sizeChart.measurements.forEach((m) => {
    const val = sizeRow[m];
    if (val !== undefined && val !== null) {
      if (typeof val === "object") {
        const formatted = (val as any).inch || (val as any).cm;
        if (formatted) values.push(String(formatted));
      } else {
        values.push(String(val));
      }
    }
  });

  if (values.length === 0) return null;
  return values.join(" × ");
}

export default function ProductSizeSelector({
  sizes,
  sizeStock,
  sizeChart,
  selectedSize,
  highlightSizes,
  onSizeChange,
  onOpenSizeGuide,
  sizeRef,
}: ProductSizeSelectorProps) {
  return (
    <div className="mt-5" ref={sizeRef}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold tracking-widest uppercase text-black">
          Size
        </span>
        <button
          onClick={onOpenSizeGuide}
          className="text-xs text-[#666] underline underline-offset-2 hover:text-primary transition-colors"
        >
          Size guide
        </button>
      </div>
      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Select Size">
        {sizes.map((size) => {
          const stock = sizeStock[size] || 0;
          const isOutOfStock = stock === 0;
          const isLowStock = !isOutOfStock && stock > 0 && stock <= 3;
          const dimensionText = getInlineDimension(sizeChart, size);

          return (
            <button
              key={size}
              role="radio"
              aria-checked={selectedSize === size}
              onClick={() => onSizeChange(selectedSize === size ? null : size)}
              disabled={isOutOfStock}
              aria-label={
                isOutOfStock
                  ? `${size} - Out of Stock`
                  : isLowStock
                  ? `${size} - Only ${stock} left`
                  : `Select size ${size}`
              }
              aria-pressed={selectedSize === size}
              className={clsx(
                "relative min-w-16 px-4 py-3 flex flex-col items-center justify-center font-bold text-xs tracking-wide uppercase transition-all duration-150 select-none",
                isOutOfStock
                  ? "bg-gray-100 text-gray-300 cursor-not-allowed line-through"
                  : selectedSize === size
                  ? "bg-primary text-white"
                  : highlightSizes
                  ? "bg-primary/10 text-primary animate-pulse"
                  : "bg-zinc-100 text-black hover:bg-zinc-200"
              )}
            >
              <div className="flex flex-col items-center justify-center">
                <span>{size}</span>
                {dimensionText && (
                  <span
                    className={clsx(
                      "text-[10px] font-normal leading-none mt-0.5",
                      selectedSize === size ? "text-white/80" : "text-zinc-400"
                    )}
                  >
                    {dimensionText}
                  </span>
                )}
              </div>
              {isLowStock && (
                <span
                  className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-orange-400"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
