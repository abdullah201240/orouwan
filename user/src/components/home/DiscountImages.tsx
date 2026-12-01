import Image from "next/image";
import Link from "next/link";
import type { Discount } from "@/types";

interface DiscountImagesProps {
  discounts: Discount[];
}

export default function DiscountImages({ discounts }: DiscountImagesProps) {
  // Filter discounts that have images
  const discountsWithImages = discounts.filter((d) => d.image);

  if (discountsWithImages.length === 0) {
    return null;
  }

  return (
    <section className="w-full mt-2">
      <div className="w-full ">
        {/* Discount Images Grid - 2 per row */}
        <div className="grid grid-cols-2 gap-1 ">
          {discountsWithImages.map((discount) => {
            const imageUrl = discount.image?.startsWith("http")
              ? discount.image
              : discount.image?.startsWith("/")
              ? discount.image
              : `https://ik.imagekit.io/orouwan${discount.image}`;

            return (
              <Link
                key={discount.id}
                href={`/collections/discount-${discount.id}`}
                className="relative aspect-[4/3] overflow-hidden"
              >
                <Image
                  src={imageUrl}
                  alt={discount.name || "Discount Offer"}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, 33vw"
                />
                
                {/* Optional overlay with discount info */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent">
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                    <h3 className="text-sm md:text-base font-bold mb-1">
                      {discount.name}
                    </h3>
                    {discount.description && (
                      <p className="text-xs md:text-sm opacity-90 line-clamp-2">
                        {discount.description}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
