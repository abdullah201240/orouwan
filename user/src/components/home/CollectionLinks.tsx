import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";
import type { Category } from "@/types";

interface CollectionLinksProps {
  categories: Category[];
}

export default function CollectionLinks({ categories }: CollectionLinksProps) {
  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <section className="py-0 bg-white">
      <div className="w-full">
        <div className="grid grid-cols-2 md:grid-cols-3 w-full">
          {categories.map((collection, index) => (
            <Link
              key={collection.id}
              href={`/collections/${collection.slug}`}
              className={clsx(
                "group relative aspect-4/5 block overflow-hidden bg-zinc-900 w-full",
                index === 0 && "col-span-2 md:col-span-1" // First one is full-width on mobile, single on desktop
              )}
            >
              <Image
                src={collection.image || "/catagory/t-shirt.webp"}
                alt={collection.name}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />

              {/* Dark overlay */}
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-300" />

              <div className="absolute bottom-0 left-0 p-6 md:p-8 w-full flex items-end justify-between">
                <h4 className="text-[15px] md:text-lg font-bold tracking-[0.15em] uppercase text-white font-heading relative pb-1.5 pointer-events-none drop-shadow-md">
                  {collection.name}
                  <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-white transition-all duration-350 ease-out group-hover:w-full" />
                </h4>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
