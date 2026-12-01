"use client";

import { useState } from "react";
import { Tag, ChevronDown, ChevronUp, Ticket, ShoppingBag, Layers, Percent } from "lucide-react";
import type { Discount } from "@/types";
import Price from "@/components/common/Price";

interface CollectionPromotionsProps {
  discounts: Discount[];
}

export default function CollectionPromotions({ discounts }: CollectionPromotionsProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!discounts || discounts.length === 0) return null;

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getDiscountIcon = (type: string) => {
    switch (type) {
      case "percentage": return <Percent size={16} />;
      case "fixed_amount": return <Ticket size={16} />;
      case "first_order": return <Ticket size={16} />;
      case "bogo": return <ShoppingBag size={16} />;
      case "tiered": return <Layers size={16} />;
      case "cart_total": return <ShoppingBag size={16} />;
      default: return <Tag size={16} />;
    }
  };

  const formatDiscountValue = (discount: Discount): React.ReactNode => {
    switch (discount.type) {
      case "percentage": return `${discount.value}% OFF`;
      case "fixed_amount": return <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF</span>;
      case "first_order": return (
        <span>
          {Number(discount.value ?? 0) <= 100 
            ? `${discount.value}% OFF (First Order)` 
            : <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF (First Order)</span>}
        </span>
      );
      case "bogo": return `BUY ${discount.buyQuantity} GET ${discount.getQuantity} FREE`;
      case "tiered": return `Up to ${Math.max(...(discount.tiers?.map(t => t.value) || [0]))}% OFF`;
      case "cart_total": return <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF</span>;
      default: return "Discount";
    }
  };

  return (
    <div className="px-4 md:px-8 mb-8">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">
          <Tag size={14} />
        </div>
        <h2 className="text-sm font-bold tracking-[0.05em] uppercase text-black">
          Available Promotions ({discounts.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {discounts.map((discount) => {
          const isExpanded = expandedId === discount.id;
          
          return (
            <div 
              key={discount.id}
              className={`border transition-all duration-300 rounded-xl overflow-hidden ${
                isExpanded ? "border-black shadow-sm" : "border-[#ebebeb] hover:border-[#ccc]"
              }`}
            >
              {/* Header / Trigger */}
              <button
                onClick={() => toggleExpand(discount.id)}
                className="w-full flex items-center justify-between p-4 text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg transition-colors ${
                    isExpanded ? "bg-primary text-white" : "bg-gray-100 text-gray-500 group-hover:bg-gray-200"
                  }`}>
                    {getDiscountIcon(discount.type)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-black uppercase tracking-wide">
                      {discount.name}
                    </h3>
                    <p className="text-xs font-semibold text-primary mt-0.5">
                      {formatDiscountValue(discount)}
                    </p>
                  </div>
                </div>
                {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {/* Expandable Table Content */}
              {isExpanded && (
                <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="bg-gray-50 rounded-lg p-3 mb-3">
                    <p className="text-xs text-[#666] leading-relaxed">
                      {discount.description || "No description available for this promotion."}
                    </p>
                  </div>

                  {/* Dynamic Table based on type */}
                  <div className="overflow-hidden rounded-lg border border-[#ebebeb]">
                    <table className="w-full text-xs">
                      <thead className="bg-[#f9f9f9] border-b border-[#ebebeb]">
                        <tr>
                          <th className="px-3 py-2 text-left font-bold text-[#888] uppercase tracking-wider">Condition</th>
                          <th className="px-3 py-2 text-right font-bold text-[#888] uppercase tracking-wider">Benefit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ebebeb]">
                        {discount.type === "percentage" && (
                          <tr>
                            <td className="px-3 py-2.5 text-[#555]">Any applicable item</td>
                            <td className="px-3 py-2.5 text-right font-bold text-black">{discount.value}% OFF</td>
                          </tr>
                        )}
                        {discount.type === "fixed_amount" && (
                          <tr>
                            <td className="px-3 py-2.5 text-[#555]">Any applicable item</td>
                            <td className="px-3 py-2.5 text-right font-bold text-black">
                              <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF</span>
                            </td>
                          </tr>
                        )}
                        {discount.type === "first_order" && (
                          <tr>
                            <td className="px-3 py-2.5 text-[#555]">First order only{discount.isFirstOrderOnly ? " (New customers)" : ""}</td>
                            <td className="px-3 py-2.5 text-right font-bold text-black">
                              {Number(discount.value ?? 0) <= 100 ? (
                                `${discount.value}% OFF`
                              ) : (
                                <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF</span>
                              )}
                            </td>
                          </tr>
                        )}
                        {discount.type === "bogo" && (
                          <tr>
                            <td className="px-3 py-2.5 text-[#555]">Buy {discount.buyQuantity} items</td>
                            <td className="px-3 py-2.5 text-right font-bold text-black">Get {discount.getQuantity} Free</td>
                          </tr>
                        )}
                        {discount.type === "cart_total" && (
                          <tr>
                            <td className="px-3 py-2.5 text-[#555]">
                              <span className="inline-flex items-center gap-1">Spend over <Price amount={discount.minSpend ?? 0} /></span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold text-black">
                              <span className="inline-flex items-center gap-0.5"><Price amount={discount.value ?? 0} /> OFF</span>
                            </td>
                          </tr>
                        )}
                        {discount.type === "tiered" && (
                          discount.tiers?.map((tier, idx) => (
                            <tr key={`tier-${tier.min}-${idx}`}>
                              <td className="px-3 py-2.5 text-[#555]">Buy {tier.min}+ items</td>
                              <td className="px-3 py-2.5 text-right font-bold text-black">{tier.value}% OFF</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Promo Code if exists */}
                  {discount.code && (
                    <div className="mt-4 flex items-center justify-between p-3 bg-primary/5 border border-dashed border-primary/30 rounded-lg">
                      <div className="flex flex-col">
                        <span className="text-xs uppercase font-bold text-[#888]">Promo Code</span>
                        <span className="text-sm font-mono font-bold text-black">{discount.code}</span>
                      </div>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(discount.code || "");
                          // Add a small toast or visual feedback here if needed
                        }}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        COPY CODE
                      </button>
                    </div>
                  )}

                  {/* Validity */}
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#999] uppercase font-bold tracking-widest">
                    <span>Valid until: {discount.endDate ? new Date(discount.endDate).toLocaleDateString() : "No Expiry"}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
