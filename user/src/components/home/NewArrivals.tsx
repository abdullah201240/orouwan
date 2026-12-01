import ProductCard from "@/components/product/ProductCard";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Product, Discount } from "@/types";
import { transformProductsToCardData } from "@/lib/product-transformers";

interface NewArrivalsProps {
  products: Product[];
  discounts?: Discount[];
}

export default function NewArrivals({ products, discounts = [] }: NewArrivalsProps) {
  if (!products || products.length === 0) {
    return null;
  }

  // Transform products to card data with discount information
  const cardData = transformProductsToCardData(products, undefined, discounts);

  return (
    <section className="py-4 bg-white relative overflow-hidden">
      {/* Decorative blurry spot */}
      <div className="absolute top-0 -left-[20%] w-[50%] h-[50%] bg-zinc-100 rounded-full blur-[120px] -z-10 opacity-60"></div>

      <div className="w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 gap-6">
          <div className="max-w-2xl mx-auto">
            <h3 className="text-lg md:text-lg font-semibold text-black">
              NEW ARRIVALS
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-px gap-y-8 md:gap-y-8">
          {cardData.map((card, index) => (
            <ProductCard
              key={card.variantId}
              id={card.slug}
              variantId={card.variantId}
              name={card.name}
              price={card.price}
              image={card.image}
              hoverImage={card.hoverImage}
              colors={card.colors}
              soldOut={card.soldOut}
              sizes={card.sizes || []}
              sizeStock={card.sizeStock || {}}
              priority={index < 4}
              discountedPrice={card.discountedPrice}
              discountValue={card.discountValue}
              discountType={card.discountType}
              tiers={card.tiers}
            />
          ))}
        </div>

        {/* View All Button */}
        <div className="flex justify-center mt-12">
          <Link
            href="/collections/new-arrivals"
            className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-white text-sm font-semibold tracking-wider uppercase hover:bg-primary/90 transition-colors duration-200"
          >
            View All
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
