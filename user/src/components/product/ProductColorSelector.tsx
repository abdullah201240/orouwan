"use client";

import Image from "next/image";

interface VariantData {
  slug: string;
  colorName?: string;
  colorHex?: string;
  images?: string[];
}

interface ProductColorSelectorProps {
  variants: VariantData[];
  currentSlug: string;
  colorName?: string;
  colorCount: number;
  onColorChange: (slug: string) => void;
}

export default function ProductColorSelector({
  variants,
  currentSlug,
  colorName,
  colorCount,
  onColorChange,
}: ProductColorSelectorProps) {
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold tracking-widest uppercase text-black">
          Color
        </span>
        <span className="text-xs text-[#666]">
          {colorCount} {colorCount === 1 ? "color" : "colors"} available
        </span>
      </div>
      <div className="flex items-center gap-2" role="radiogroup" aria-label="Select Color">
        {variants.length > 0 ? (
          variants.map((v) => {
            const colorHex = v.colorHex || "#ddd";
            const isWhite =
              colorHex.toLowerCase() === "#ffffff" ||
              colorHex.toLowerCase() === "#fff" ||
              colorHex.toLowerCase() === "white";
            const isActive = currentSlug === v.slug;

            return (
              <button
                key={v.slug}
                role="radio"
                aria-checked={isActive}
                title={v.colorName}
                aria-label={v.colorName || "Color option"}
                aria-pressed={isActive}
                onClick={() => onColorChange(v.slug)}
                className={`relative w-11 h-11 rounded-none overflow-hidden transition-all duration-200 ${
                  isActive
                    ? "ring-2 ring-offset-2 ring-black"
                    : "hover:ring-1 hover:ring-offset-1 hover:ring-primary"
                }`}
              >
                {v.images && v.images.length > 0 ? (
                  <Image
                    src={v.images[0]}
                    alt={v.colorName || "Color option"}
                    fill
                    className="object-cover"
                    sizes="40px"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{
                      backgroundColor: colorHex,
                      boxShadow: isWhite ? "inset 0 0 0 1px #ddd" : "none",
                    }}
                  />
                )}
              </button>
            );
          })
        ) : (
          <p className="text-xs text-[#666]">No other colors available</p>
        )}
      </div>
      <p className="mt-2 text-xs text-[#666]">{colorName || "Original"}</p>
    </div>
  );
}
