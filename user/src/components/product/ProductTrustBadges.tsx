"use client";

import { CreditCard, RefreshCw, ShieldCheck } from "lucide-react";

interface ProductTrustBadgesProps {
  soldOut: boolean;
}

export default function ProductTrustBadges({ soldOut }: ProductTrustBadgesProps) {
  if (soldOut) return null;

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-2 bg-[#FAF9F6] p-4">
        <div className="flex flex-col items-center justify-center text-center">
          <CreditCard size={18} className="text-[#9A7B4D] mb-1.5" />
          <span className="text-xs font-bold tracking-wider uppercase text-zinc-800">COD Available</span>
        </div>
        <div className="flex flex-col items-center justify-center text-center border-x border-zinc-200/80 px-1">
          <RefreshCw size={17} className="text-[#9A7B4D] mb-1.5" />
          <span className="text-xs font-bold tracking-wider uppercase text-zinc-800">7-Day Returns</span>
        </div>
        <div className="flex flex-col items-center justify-center text-center">
          <ShieldCheck size={18} className="text-[#9A7B4D] mb-1.5" />
          <span className="text-xs font-bold tracking-wider uppercase text-zinc-800">Secure Checkout</span>
        </div>
      </div>
    </>
  );
}
