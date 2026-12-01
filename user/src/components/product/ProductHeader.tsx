"use client";

import Price from "@/components/common/Price";

interface ProductHeaderProps {
  name: string;
  id?: string;
  price: string;
  discountedPrice: number;
  originalPrice: number;
  discountPercentage: number;
  hasPriceDiscount: boolean;
}

export default function ProductHeader({
  name,
  id,
  price,
  discountedPrice,
  originalPrice,
  discountPercentage,
  hasPriceDiscount,
}: ProductHeaderProps) {
  return (
    <>
      {/* Product Name */}
      <h1 className="text-xl md:text-2xl font-semibold text-black leading-tight tracking-[-0.01em]">
        {name}
      </h1>

      {/* ID */}
      {id && (
        <div className="mt-1">
          <span className="text-xs font-medium tracking-[0.06em] text-zinc-500 uppercase">
            ID: {id}
          </span>
        </div>
      )}

      {/* Price */}
      <div className="mt-2 flex items-baseline gap-3">
        {hasPriceDiscount ? (
          <>
            <Price amount={discountedPrice.toFixed(0)} className="text-lg md:text-xl font-bold text-red-600" />
            <Price amount={originalPrice.toFixed(0)} className="text-sm md:text-base text-zinc-400 line-through font-normal" />
            <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded">
              {discountPercentage.toFixed(0)}% OFF
            </span>
          </>
        ) : (
          <Price amount={price} className="text-lg md:text-xl font-bold text-black" />
        )}
      </div>
    </>
  );
}
