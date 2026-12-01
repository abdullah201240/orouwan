"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Image from "next/image";
import type { SizeChart } from "@/services/sizes.service";

interface ProductSizeGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sizeChart: SizeChart | null;
}

export default function ProductSizeGuide({
  open,
  onOpenChange,
  sizeChart,
}: ProductSizeGuideProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4 border-b border-[#e5e5e5] px-6">
          <SheetTitle className="text-[18px] font-semibold text-black">
            Size Guide
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 px-6 pb-6">
          {sizeChart && sizeChart.sizes && sizeChart.sizes.length > 0 ? (
            <div className="space-y-6">
              {/* Name & Description */}
              <div>
                <h3 className="text-[16px] font-semibold text-black mb-2">
                  {sizeChart.name}
                </h3>
                {sizeChart.description && (
                  <p className="text-[14px] text-[#555] leading-relaxed">
                    {sizeChart.description}
                  </p>
                )}
              </div>

              {/* Unit Badge */}
              <div className="inline-flex items-center px-3 py-1.5 bg-zinc-100 rounded-full">
                <span className="text-[12px] font-semibold text-black uppercase tracking-wide">
                  Measurements in{" "}
                  {sizeChart.unit === "both"
                    ? "CM & Inches"
                    : (sizeChart.unit || "").toUpperCase()}
                </span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-black">
                      <th className="py-3 px-4 text-left font-bold text-black">Size</th>
                      {sizeChart.measurements?.map((measurement) => (
                        <th
                          key={measurement}
                          className="py-3 px-4 text-left font-bold text-black capitalize"
                        >
                          {measurement}
                          {sizeChart.unit === "both" && (
                            <>
                              <br />
                              <span className="text-xs font-normal">(cm / inch)</span>
                            </>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sizeChart.sizes?.map((row, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-zinc-200 hover:bg-zinc-50 transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-black">{row.size}</td>
                        {sizeChart.measurements?.map((measurement) => {
                          const val = row[measurement];
                          if (
                            sizeChart.unit === "both" &&
                            typeof val === "object" &&
                            val !== null
                          ) {
                            const cm = (val as { cm?: string | number })?.cm;
                            const inch = (val as { inch?: string | number })?.inch;
                            return (
                              <td key={measurement} className="py-3 px-4 text-zinc-700">
                                {cm || inch ? (
                                  <div className="space-y-1">
                                    {cm && <div>{cm} cm</div>}
                                    {inch && <div>{inch}&Prime;</div>}
                                  </div>
                                ) : (
                                  "-"
                                )}
                              </td>
                            );
                          }
                          return (
                            <td key={measurement} className="py-3 px-4 text-zinc-700">
                              {val !== undefined && val !== null && val !== '' ? String(val) : "-"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Fit Guide Image */}
              {sizeChart.fitGuideImage && (
                <div className="mt-6">
                  <h4 className="text-[14px] font-semibold text-black mb-3 uppercase tracking-wide">
                    How to Measure
                  </h4>
                  <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden">
                    <Image
                      src={sizeChart.fitGuideImage}
                      alt="Size guide illustration"
                      fill
                      className="object-contain"
                      sizes="(max-width: 640px) 100vw, 480px"
                    />
                  </div>
                </div>
              )}

              {/* Measurement Tips */}
              <div className="bg-zinc-50 p-4 rounded-lg">
                <h4 className="text-[14px] font-semibold text-black mb-2">
                  Measurement Tips
                </h4>
                <ul className="space-y-2 text-[13px] text-[#555]">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-1 h-1 rounded-full bg-[#999] shrink-0" />
                    Use a soft measuring tape for accurate results
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-1 h-1 rounded-full bg-[#999] shrink-0" />
                    Measure while standing naturally
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-1 h-1 rounded-full bg-[#999] shrink-0" />
                    If between sizes, size up for a relaxed fit
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-[14px] text-[#888]">
                No size guide available for this product.
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
