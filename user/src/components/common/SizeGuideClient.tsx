"use client";

import { useState, useEffect } from "react";
import DOMPurify from "isomorphic-dompurify";
import { getSizeCharts, SizeChart } from "@/services/sizes.service";

export default function SizeGuideClient({ initialData = [] }: { initialData?: SizeChart[] }) {
  const [sizeCharts, setSizeCharts] = useState<SizeChart[]>(initialData);
  const [activeChart, setActiveChart] = useState<string | null>(initialData[0]?.id || null);
  const [loading, setLoading] = useState(initialData.length === 0);

  useEffect(() => {
    async function fetchSizeCharts() {
      if (initialData.length > 0) return;
      try {
        const response = await getSizeCharts();
        if (response.data && response.data.length > 0) {
          setSizeCharts(response.data);
          setActiveChart(response.data[0].id);
        }
      } catch (error) {
        console.error("Failed to fetch size charts:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSizeCharts();
  }, [initialData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#6B9E8B] border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  if (sizeCharts.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-15">
        <div className="w-full px-4 md:px-8 py-8 md:py-12">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
              Size Guide
            </h1>
            <p className="text-gray-600">
              Size charts are currently unavailable. Please contact us for sizing assistance.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentChart = sizeCharts.find(chart => chart.id === activeChart);

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
            Size Guide
          </h1>
          <p className="text-gray-600 mb-8">
            Find your perfect fit with our comprehensive size charts. All measurements are in {currentChart?.unit === 'cm' ? 'centimeters' : currentChart?.unit === 'both' ? 'inches and centimeters' : 'inches'}.
          </p>

          {/* Category Tabs */}
          <div className="flex gap-2 mb-8 border-b border-gray-200 overflow-x-auto">
            {sizeCharts.map((chart) => (
              <button
                key={chart.id}
                onClick={() => setActiveChart(chart.id)}
                className={`px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeChart === chart.id
                    ? "border-b-2 border-[#6B9E8B] text-[#6B9E8B]"
                    : "text-gray-500 hover:text-[#6B9E8B]"
                }`}
              >
                {chart.name}
              </button>
            ))}
          </div>

          {currentChart && (
            <>
              {/* Size Chart Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#6B9E8B]">
                      <th className="py-3 px-4 text-left font-bold">Size</th>
                      {currentChart.measurements.map((measurement) => (
                        <th
                          key={measurement}
                          className="py-3 px-4 text-left font-bold capitalize"
                        >
                          {measurement}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentChart.sizes.map((row, idx) => (
                      <tr key={idx} className="border-b border-gray-200">
                        <td className="py-3 px-4 font-semibold">{row.size}</td>
                        {currentChart.measurements.map((measurement) => {
                          const val = row[measurement];
                          let renderedVal = "-";
                          
                          if (val !== undefined && val !== null) {
                            if (typeof val === "object") {
                              const cm = (val as any).cm || "";
                              const inch = (val as any).inch || "";
                              if (currentChart.unit === "cm") renderedVal = `${cm} cm`;
                              else if (currentChart.unit === "inch") renderedVal = `${inch}"`;
                              else renderedVal = `${inch}" / ${cm} cm`;
                            } else {
                              if (currentChart.unit === "cm") renderedVal = `${val} cm`;
                              else if (currentChart.unit === "inch") renderedVal = `${val}"`;
                              else renderedVal = String(val);
                            }
                          }

                          return (
                            <td key={measurement} className="py-3 px-4 text-gray-700">
                              {renderedVal}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Description */}
              {currentChart.description && (
                <section className="mt-8 bg-gray-50 p-6 rounded-lg">
                  <h2 className="text-lg font-bold mb-4">About This Size Chart</h2>
                  <div 
                    className="text-sm text-gray-700 prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(currentChart.description) }}
                  />
                </section>
              )}

              {/* Fit Guide Image */}
              {currentChart.fitGuideImage && (
                <section className="mt-8">
                  <h2 className="text-lg font-bold mb-4">Fit Guide</h2>
                  <img 
                    src={currentChart.fitGuideImage} 
                    alt={`${currentChart.name} fit guide`}
                    className="w-full max-w-2xl mx-auto rounded-lg"
                  />
                </section>
              )}
            </>
          )}

          {/* How to Measure */}
          <section className="mt-12 bg-gray-50 p-6 rounded-lg">
            <h2 className="text-lg font-bold mb-4">How to Measure</h2>
            <div className="space-y-3 text-sm text-gray-700">
              <p>
                <strong>Chest:</strong> Measure around the fullest part of your chest, keeping the tape measure horizontal.
              </p>
              <p>
                <strong>Waist:</strong> Measure around your natural waistline, keeping the tape measure comfortably loose.
              </p>
              <p>
                <strong>Hips:</strong> Measure around the fullest part of your hips.
              </p>
              <p>
                <strong>Length:</strong> Measure from the highest point of the shoulder to the bottom hem.
              </p>
              <p>
                <strong>Shoulder:</strong> Measure from one shoulder seam to the other across the back.
              </p>
              <p>
                <strong>Inseam:</strong> Measure from the crotch seam to the bottom of the leg.
              </p>
            </div>
          </section>

          {/* Tips */}
          <section className="mt-8 bg-gray-50 p-6 rounded-lg">
            <h2 className="text-lg font-bold mb-4">Fitting Tips</h2>
            <ul className="space-y-2 text-sm text-gray-700 list-disc pl-5">
              <li>If you&apos;re between sizes, we recommend sizing up for a more comfortable fit</li>
              <li>For an oversized look, consider going one size up</li>
              <li>Our products are designed to fit true to size</li>
              <li>
                Still unsure?{" "}
                <a
                  href="/contact"
                  className="text-[#6B9E8B] hover:underline font-semibold"
                >
                  Contact us
                </a>{" "}
                for personalized sizing advice
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
