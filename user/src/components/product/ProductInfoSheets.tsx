"use client";

import { Info, Truck } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface ProductInfoSheetProduct {
  longDescription?: string;
  description?: string;
  details?: string[];
  care?: string;
  shipping: {
    details?: string;
  };
}

interface ProductInfoSheetsProps {
  activeSheet: "description" | "details" | "care" | "shipping" | null;
  onClose: () => void;
  product: ProductInfoSheetProduct;
  sanitize: (html: string) => string;
  cleanDescription: (text: string) => string;
  onSetSheet: (sheet: "description" | "details" | "care" | "shipping" | null) => void;
}

export default function ProductInfoSheets({
  activeSheet,
  onClose,
  product,
  sanitize,
  cleanDescription,
  onSetSheet,
}: ProductInfoSheetsProps) {
  return (
    <>
      {/* Info Triggers */}
      <div className="mt-6 border-t border-[#e5e5e5] pt-1 space-y-1">
        {(product.longDescription || product.description) && (
          <button
            onClick={() => onSetSheet("description")}
            className="w-full flex items-center justify-between py-3.5 text-left hover:opacity-70 transition-opacity border-b border-zinc-100"
          >
            <div className="flex items-center gap-2.5">
              <Info size={16} className="text-[#9A7B4D]" />
              <span className="text-xs font-semibold tracking-[0.12em] uppercase text-black">
                Product Description
              </span>
            </div>
            <span className="text-zinc-400 text-xs">➔</span>
          </button>
        )}

        {product.details && product.details.length > 0 && (
          <button
            onClick={() => onSetSheet("details")}
            className="w-full flex items-center justify-between py-3.5 text-left hover:opacity-70 transition-opacity border-b border-zinc-100"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[#9A7B4D] font-bold text-xs select-none w-4 text-center">•</span>
              <span className="text-xs font-semibold tracking-[0.12em] uppercase text-black">
                Details
              </span>
            </div>
            <span className="text-zinc-400 text-xs">➔</span>
          </button>
        )}

        {product.care && (
          <button
            onClick={() => onSetSheet("care")}
            className="w-full flex items-center justify-between py-3.5 text-left hover:opacity-70 transition-opacity border-b border-zinc-100"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-[#9A7B4D] font-bold text-xs select-none w-4 text-center">✦</span>
              <span className="text-xs font-semibold tracking-[0.12em] uppercase text-black">
                Care Guide
              </span>
            </div>
            <span className="text-zinc-400 text-xs">➔</span>
          </button>
        )}

        {product.shipping.details && (
          <button
            onClick={() => onSetSheet("shipping")}
            className="w-full flex items-center justify-between py-3.5 text-left hover:opacity-70 transition-opacity border-b border-zinc-100"
          >
            <div className="flex items-center gap-2.5">
              <Truck size={16} className="text-[#9A7B4D]" />
              <span className="text-xs font-semibold tracking-[0.12em] uppercase text-black">
                Shipping Details
              </span>
            </div>
            <span className="text-zinc-400 text-xs">➔</span>
          </button>
        )}
      </div>

      {/* Slide-out Sheet */}
      <Sheet open={activeSheet !== null} onOpenChange={(open) => !open && onClose()}>
        <SheetContent
          side="right"
          className="w-full! sm:max-w-2xl! md:max-w-3xl! lg:max-w-5xl! bg-white text-[#2C3E50] p-0 border-l border-zinc-200 flex flex-col h-full"
        >
          <SheetHeader className="px-8 md:px-12 py-8 border-b border-zinc-200/60 flex flex-row items-center justify-between space-y-0 shrink-0">
            <SheetTitle className="font-serif text-[28px] md:text-[34px] font-normal text-[#0A2240] tracking-tight">
              {activeSheet === "description" && "Product Description"}
              {activeSheet === "details" && "Product Details"}
              {activeSheet === "care" && "Care Guide"}
              {activeSheet === "shipping" && "Shipping & Returns"}
            </SheetTitle>
          </SheetHeader>

          <div className="p-8 md:p-12 overflow-y-auto flex-1 no-scrollbar">
            {activeSheet === "description" && (
              <div className="space-y-6">
                <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-[#0A2240]">
                  Description
                </h4>
                <div className="text-sm text-[#2C3E50] leading-[1.8] font-normal">
                  {product.longDescription ? (
                    product.longDescription.includes("<") ? (
                      <div
                        className="rich-text whitespace-pre-line"
                        dangerouslySetInnerHTML={{
                          __html: sanitize(cleanDescription(product.longDescription)),
                        }}
                      />
                    ) : (
                      <p className="whitespace-pre-line">
                        {cleanDescription(product.longDescription)}
                      </p>
                    )
                  ) : product.description ? (
                    product.description.includes("<") ? (
                      <div
                        className="rich-text whitespace-pre-line"
                        dangerouslySetInnerHTML={{
                          __html: sanitize(cleanDescription(product.description)),
                        }}
                      />
                    ) : (
                      <p className="whitespace-pre-line">
                        {cleanDescription(product.description)}
                      </p>
                    )
                  ) : null}
                </div>
              </div>
            )}

            {activeSheet === "details" && product.details && (
              <div className="space-y-6">
                <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-[#0A2240]">
                  Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                  <ul className="space-y-4">
                    {product.details.slice(0, Math.ceil(product.details.length / 2)).map((detail, i) => (
                      <li
                        key={`col1-${i}`}
                        className="relative pl-5 text-sm text-[#2C3E50] leading-relaxed list-none before:content-['•'] before:absolute before:left-0 before:text-[#0A2240] before:font-bold"
                      >
                        {detail}
                      </li>
                    ))}
                  </ul>
                  <ul className="space-y-4">
                    {product.details.slice(Math.ceil(product.details.length / 2)).map((detail, i) => (
                      <li
                        key={`col2-${i}`}
                        className="relative pl-5 text-sm text-[#2C3E50] leading-relaxed list-none before:content-['•'] before:absolute before:left-0 before:text-[#0A2240] before:font-bold"
                      >
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeSheet === "care" && product.care && (
              <div className="space-y-6">
                <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-[#0A2240]">
                  Care Guide
                </h4>
                <p className="text-sm text-[#2C3E50] leading-[1.8] whitespace-pre-line">
                  {product.care}
                </p>
              </div>
            )}

            {activeSheet === "shipping" && product.shipping.details && (
              <div className="space-y-6">
                <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-[#0A2240]">
                  Shipping & Returns
                </h4>
                <div
                  className="rich-text text-sm text-[#2C3E50] leading-[1.8] whitespace-pre-line"
                  dangerouslySetInnerHTML={{ __html: sanitize(product.shipping.details) }}
                />
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
