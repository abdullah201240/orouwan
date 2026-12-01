import { Category } from "./category.types";
import { Product } from "./product.types";
import { HeroBanner } from "./banner.types";

export type { HeroBanner };

export interface HomepageData {
  hero: HeroBanner;
  featuredCategories: Category[];
  newArrivals: Product[];
  featuredProducts: Product[];
}
