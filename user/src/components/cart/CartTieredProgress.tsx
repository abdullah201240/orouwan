"use client";

import { useState, useEffect, useMemo } from "react";
import { useCart } from "@/lib/cart-context";
import { getDiscounts } from "@/services/discounts.service";
import type { Discount } from "@/types";
import { Tag } from "lucide-react";

export default function CartTieredProgress() {
  const { items, totalItems } = useCart();
  const [discounts, setDiscounts] = useState<Discount[]>([]);

  useEffect(() => {
    getDiscounts({ isActive: true })
      .then((data) => setDiscounts(data))
      .catch(() => {});
  }, []);

  const tieredDiscount = useMemo(() => {
    return discounts.find(
      (d) => d.type === "tiered" && d.isActive && d.tiers && d.tiers.length > 0
    );
  }, [discounts]);

  if (!tieredDiscount || totalItems === 0) return null;

  const sortedTiers = [...tieredDiscount.tiers!].sort((a, b) => a.min - b.min);
  
  // Count qualifying items
  const qualifyingQty = items.reduce((sum, item) => {
    if (tieredDiscount.applyToAll) return sum + item.quantity;
    if (tieredDiscount.products?.some((p: any) => p.id === item.productId || p.id === item.variantId))
      return sum + item.quantity;
    if (
      (item as any).categoryId &&
      tieredDiscount.categories?.some((c: any) => c.id === (item as any).categoryId)
    )
      return sum + item.quantity;
    return sum;
  }, 0);

  if (!tieredDiscount.applyToAll && qualifyingQty === 0) return null;
  const effectiveQty = tieredDiscount.applyToAll ? totalItems : qualifyingQty;

  const currentTier = [...sortedTiers].reverse().find((t) => effectiveQty >= t.min) ?? null;
  const nextTier = sortedTiers.find((t) => effectiveQty < t.min) ?? null;

  const maxMin = sortedTiers[sortedTiers.length - 1].min;
  const progress = Math.min(100, Math.max(0, (effectiveQty / maxMin) * 100));
  
  let message = "";
  if (nextTier) {
    const itemsNeeded = nextTier.min - effectiveQty;
    message = `Add ${itemsNeeded} more to save ${nextTier.value}%`;
  } else if (currentTier) {
    message = `Max ${currentTier.value}% savings applied!`;
  }

  return (
    <div className="bg-[#FAF9F6] p-3 border border-[#E5E0D8]/60">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 text-[#9A7B4D] font-bold text-[10px] tracking-[0.1em] uppercase">
          <Tag size={12} className="shrink-0" />
          <span>Volume Discount ({effectiveQty}/{maxMin})</span>
        </div>
        <span className="text-[10px] font-semibold text-zinc-700">
          {message}
        </span>
      </div>

      {/* Progress Bar Track */}
      <div className="w-full h-1 bg-zinc-200 overflow-hidden">
        <div
          className="h-full bg-[#9A7B4D] transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
