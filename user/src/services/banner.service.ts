import { apiGet } from "@/lib/api-client";
import type { Banner, HeroBanner, BannerScrollItem } from "@/types";

/**
 * Fetch the active hero banner for homepage
 */
export async function getHeroBanner(): Promise<HeroBanner> {
  return apiGet<HeroBanner>("/banners/hero");
}

/**
 * Fetch all active top banners for scrolling marquee
 */
export async function getActiveBanners(): Promise<Banner[]> {
  return apiGet<Banner[]>("/banners/top");
}

/**
 * Fetch banner scroll items (simplified: just title + primaryLink for top banners)
 */
export async function getBannerScrollItems(): Promise<BannerScrollItem[]> {
  const banners = await getActiveBanners();

  if (banners.length === 0) {
    return [];
  }

  const items: BannerScrollItem[] = [];

  banners.forEach((banner) => {
    if (banner.title && banner.primaryLink) {
      items.push({
        text: banner.title,
        link: banner.primaryLink,
      });
    }
  });

  return items;
}
