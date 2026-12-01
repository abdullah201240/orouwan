"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import { trackAddToCart } from "@/components/seo/DataLayer";

interface SizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    variantId: string;
    slug: string;
    name: string;
    price: string;
    image: string;
    sizes: string[];
    sizeStock?: { [key: string]: number };
    item_category?: string;  // GTM category name
    colorName?: string;       // GTM variant/color name
  };
}

export default function SizeModal({ isOpen, onClose, product }: SizeModalProps) {
  // Auto-select first available size
  const firstAvailable = product.sizes.find((s) => (product.sizeStock?.[s] || 0) > 0) ?? null;
  const [selectedSize, setSelectedSize] = useState<string | null>(firstAvailable);
  const { addItem } = useCart();

  // Re-initialise when product changes
  useEffect(() => {
    const first = product.sizes.find((s) => (product.sizeStock?.[s] || 0) > 0) ?? null;
    setSelectedSize(first);
  }, [product.variantId, product.sizes, product.sizeStock]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  const handleAddToCart = async () => {
    if (!selectedSize) return;
    const stock = product.sizeStock?.[selectedSize] || 0;
    if (stock === 0) return;
    await addItem(product.variantId, 1, selectedSize);

    // Fire GTM add_to_cart event with full item details
    trackAddToCart({
      item_id: product.variantId,
      item_name: product.name,
      price: Number(product.price.replace(/[^0-9.]/g, '')) || 0,
      quantity: 1,
      item_category: product.item_category || undefined,
      item_variant: product.colorName || selectedSize,
    });

    onClose();
    setSelectedSize(firstAvailable);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full max-w-sm mx-0 sm:mx-4 sm:rounded-sm shadow-xl animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 duration-200">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded transition-colors z-10"
          aria-label="Close"
        >
          <X size={18} strokeWidth={1.5} className="text-gray-500" />
        </button>

        {/* Product preview */}
        <div className="flex items-center gap-4 px-5 pt-5 pb-4 border-b border-zinc-100">
          {product.image && (
            <div className="relative w-14 h-16 shrink-0 bg-zinc-100 overflow-hidden rounded-sm">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                sizes="56px"
              />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-black leading-snug line-clamp-2">{product.name}</h2>
            <p className="text-[12px] text-zinc-500 mt-0.5">Select your size to add to cart</p>
          </div>
        </div>

        <div className="p-5">
          {/* Size grid */}
          <div className="grid grid-cols-4 gap-2 mb-5">
            {product.sizes.map((size) => {
              const stock = product.sizeStock?.[size] || 0;
              const isOutOfStock = stock === 0;
              const isLowStock = !isOutOfStock && stock <= 3;

              return (
                <button
                  key={size}
                  onClick={() => !isOutOfStock && setSelectedSize(size)}
                  disabled={isOutOfStock}
                  className={`relative h-12 text-sm font-semibold border transition-all duration-150 ${
                    isOutOfStock
                      ? "border-gray-200 text-gray-300 bg-gray-50 cursor-not-allowed line-through"
                      : selectedSize === size
                      ? "border-primary bg-primary text-white"
                      : "border-zinc-200 text-black hover:border-black"
                  }`}
                >
                  {size}
                  {isLowStock && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-orange-400" title={`Only ${stock} left`} />
                  )}
                </button>
              );
            })}
          </div>

          {/* ATC button */}
          <button
            onClick={handleAddToCart}
            disabled={!selectedSize || (product.sizeStock?.[selectedSize] || 0) === 0}
            className={`w-full h-12 text-xs font-bold tracking-widest uppercase transition-all duration-200 ${
              !selectedSize || (product.sizeStock?.[selectedSize] || 0) === 0
                ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                : "bg-primary text-white hover:bg-primary/90 active:scale-[0.98]"
            }`}
          >
            {!selectedSize
              ? "Select a Size"
              : (product.sizeStock?.[selectedSize] || 0) === 0
              ? "Out of Stock"
              : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
