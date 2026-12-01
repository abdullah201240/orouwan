export interface Banner {
  id: string;
  type: "hero" | "top";
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
  status: "active" | "inactive" | "scheduled";
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface HeroBanner {
  title: string;
  subtitle: string;
  image: string;
  primaryLink: string;
  primaryLabel: string;
  secondaryLink: string;
  secondaryLabel: string;
}

export interface BannerScrollItem {
  text: string;
  link?: string;
}

export interface PaginatedBanners {
  data: Banner[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
