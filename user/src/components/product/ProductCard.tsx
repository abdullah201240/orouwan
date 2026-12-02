"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Price from "@/components/common/Price";

interface ProductCardProps {
  id: string;
  variantId?: string;
  name: string;
  price: string;
  image: string;
  hoverImage?: string;
  colors?: number;
  soldOut?: boolean;
  sizes?: string[];
  sizeStock?: { [key: string]: number };
  priority?: boolean;
  discountedPrice?: number;
  discountValue?: number;
  discountType?: string;
  tiers?: { min: number; value: number }[];
}

export default function ProductCard({
  id,
  variantId,
  name,
  price,
  image,
  hoverImage,
  colors = 1,
  soldOut = false,
  sizes = ["S", "M", "L", "XL", "2XL"],
  sizeStock = {},
  priority = false,
  discountedPrice,
  discountValue,
  discountType,
  tiers,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Link 
      href={`/products/${id}`} 
      className="group flex flex-col h-full transition-transform duration-500 ease-out hover:scale-[1.01]"
      onMouseEnter={() => setIsHovered(true)}
    >
      <div className="relative overflow-hidden bg-zinc-100 aspect-3/4 mb-4 w-full">
        {hoverImage && image ? (
          <>
            {/* Main Image - fades out on hover */}
            <div className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-0">
              <Image
                src={image}
                alt={name}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                className="object-cover object-center transition-transform duration-750 ease-out group-hover:scale-103"
                priority={priority}
                loading={priority ? "eager" : "lazy"}
                quality={75}
              />
            </div>
            {/* Hover Image - only rendered when hovered or on mobile touch */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {isHovered && hoverImage && (
                <Image
                  src={hoverImage}
                  alt={`${name} - hover`}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                  className="object-cover object-center transition-transform duration-750 ease-out group-hover:scale-103"
                  loading="lazy"
                  quality={75}
                />
              )}
            </div>
          </>
        ) : image ? (
          /* Single image - no hover effect */
          <Image
            src={image}
            alt={name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover object-center transition-transform duration-750 ease-out group-hover:scale-103"
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            quality={75}
          />
        ) : (
          /* Fallback placeholder when no image */
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-100">
            <div className="w-16 h-16 border-2 border-zinc-300 rounded-lg" />
          </div>
        )}

        {/* Sold Out Badge */}
        {soldOut && (
          <div className="absolute top-1.5 left-1.5 bg-white text-zinc-500 text-[10px] px-2 py-0.5 uppercase tracking-wider font-extrabold shadow-xs">
            Sold Out
          </div>
        )}

        {/* Discount Badge */}
        {!soldOut && discountedPrice && discountValue !== undefined && (
          <div className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[10px] px-2 py-0.5 font-extrabold shadow-xs uppercase flex items-center gap-0.5 tracking-wider">
            {discountType === 'percentage' ? (
              `Save ${discountValue}%`
            ) : (
              <>
                <span>Save </span>
                <Price amount={discountValue} />
              </>
            )}
          </div>
        )}
      </div>

      {/* Product Info - Clean Stacked Layout */}
      <div className="flex flex-col flex-1 px-1.5 pb-1">
        <h3 className="text-[13px] font-bold text-zinc-900 line-clamp-2 transition-colors duration-200 group-hover:text-primary mb-1">
          {name}
        </h3>
        
        <div className="text-[13px] font-bold flex items-center gap-2 mt-0.5">
          {discountedPrice ? (
            <>
              <Price amount={discountedPrice} className="text-red-600 font-extrabold" />
              <Price amount={price} className="text-xs text-zinc-400 line-through font-normal" />
            </>
          ) : (
            <Price amount={price} className="text-zinc-700 font-semibold" />
          )}
        </div>

        {colors > 1 && (
          <p className="text-xs font-bold text-zinc-400 tracking-widest uppercase mt-2">
            {colors} Colors Available
          </p>
        )}
        
        {/* Tiered Discount Info - Simple Display */}
        {tiers && tiers.length > 0 && (() => {
          const sortedTiers = [...tiers].sort((a, b) => a.min - b.min);
          return (
            <div className="mt-2 space-y-0.5 border-t border-zinc-50 pt-2">
              {sortedTiers.map((tier) => (
                <div key={tier.min} className="text-xs text-zinc-600">
                  <span className="font-medium">
                    Buy {tier.min}{tier.min === sortedTiers[sortedTiers.length - 1].min && sortedTiers.length > 1 ? '+' : ''} save {tier.value}%
                  </span>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </Link>
  );
}
