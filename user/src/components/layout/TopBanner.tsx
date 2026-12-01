"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getBannerScrollItems } from "@/services/banner.service";
import type { BannerScrollItem } from "@/types";

export default function TopBanner() {
  const [items, setItems] = useState<BannerScrollItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBannerItems = async () => {
      try {
        const bannerItems = await getBannerScrollItems();
        setItems(bannerItems);
      } catch {
        setError("Failed to load banners");
      } finally {
        setIsLoading(false);
      }
    };

    fetchBannerItems();
  }, []);

  if (isLoading) {
    return null;
  }

  if (error || !items || items.length === 0) {
    return null;
  }

  // Multiply items to ensure there is enough content to span way beyond any viewport width.
  // This guarantees there is no blank/empty space during translation.
  const minItems = 30;
  const repeatCount = Math.max(2, Math.ceil(minItems / items.length));
  const repeatedItems = Array(repeatCount).fill(items).flat();

  // Set duration dynamically based on the number of items to maintain a constant, slow, readable speed.
  const animationDuration = `${repeatedItems.length * 8}s`;

  return (
    <div className="bg-primary text-white text-[12px] py-2 overflow-hidden whitespace-nowrap relative w-full flex">
      <div className="flex whitespace-nowrap min-w-full">
        {/* Track 1 */}
        <div 
          className="inline-flex animate-marquee shrink-0 whitespace-nowrap"
          style={{ animationDuration }}
        >
          {repeatedItems.map((item, index) => (
            <span
              key={`track1-${index}`}
              className="px-8 font-medium tracking-widest uppercase shrink-0"
            >
              {item.link ? (
                <Link
                  href={item.link}
                  className="hover:text-gray-300 transition-colors"
                >
                  {item.text}
                </Link>
              ) : (
                item.text
              )}
            </span>
          ))}
        </div>
        {/* Track 2 (aria-hidden duplicate for seamless loop) */}
        <div 
          className="inline-flex animate-marquee shrink-0 whitespace-nowrap" 
          aria-hidden="true"
          inert={true}
          style={{ animationDuration }}
        >
          {repeatedItems.map((item, index) => (
            <span
              key={`track2-${index}`}
              className="px-8 font-medium tracking-widest uppercase shrink-0"
            >
              {item.link ? (
                <span className="hover:text-gray-300 transition-colors">
                  {item.text}
                </span>
              ) : (
                item.text
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

