"use client";

import { RefObject } from "react";
import { Truck } from "lucide-react";

interface ProductActionsProps {
  selectedSize: string | null;
  soldOut: boolean;
  sizeStock: { [key: string]: number };
  onAddToCart: () => void;
  onBuyNow: () => void;
  mainAtcRef: RefObject<HTMLDivElement>;
  isAdding?: boolean;
}

export default function ProductActions({
  selectedSize,
  soldOut,
  sizeStock,
  onAddToCart,
  onBuyNow,
  mainAtcRef,
  isAdding = false,
}: ProductActionsProps) {
  const isDisabled =
    isAdding ||
    soldOut ||
    !selectedSize ||
    (sizeStock[selectedSize!] || 0) === 0;

  const getAtcLabel = () => {
    if (isAdding) return "Adding...";
    if (soldOut) return "Sold Out";
    if (!selectedSize) return "Select a Size";
    if ((sizeStock[selectedSize] || 0) === 0) return "Out of Stock";
    return "Add to Cart";
  };

  const getBuyNowLabel = () => {
    if (isAdding) return "Please wait...";
    if (soldOut) return "Sold Out";
    if (!selectedSize) return "Select a Size to Buy";
    if ((sizeStock[selectedSize] || 0) === 0) return "Out of Stock";
    return "Buy Now (Cash on Delivery)";
  };

  return (
    <>
      {/* Buttons */}
      <div ref={mainAtcRef} className="mt-8 flex flex-col gap-3">
        <button
          onClick={onAddToCart}
          disabled={isDisabled}
          className="w-full h-12.5 text-sm font-bold tracking-[0.15em] uppercase transition-all duration-200 bg-primary text-white hover:bg-primary/90 active:scale-[0.98] disabled:bg-gray-400 disabled:text-gray-200 disabled:cursor-not-allowed"
        >
          {getAtcLabel()}
        </button>

        <button
          onClick={onBuyNow}
          disabled={isDisabled}
          className="w-full h-14 text-sm font-bold tracking-[0.15em] uppercase transition-all duration-200 border-2 border-primary bg-white text-primary hover:bg-primary/5 disabled:border-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          {getBuyNowLabel()}
        </button>
      </div>

      {/* Delivery Estimate */}
      <div className="mt-3.5 flex items-center justify-center gap-2 text-xs text-zinc-700 bg-[#FAF9F6] border border-zinc-200/60 py-2.5 px-3 rounded-md select-none">
        <Truck size={15} className="text-[#9A7B4D] shrink-0" />
        <span>
          Delivery in <span className="font-semibold text-black">1–2 days</span> inside Dhaka,{" "}
          <span className="font-semibold text-black">3–5 days</span> nationwide.
        </span>
      </div>
    </>
  );
}
