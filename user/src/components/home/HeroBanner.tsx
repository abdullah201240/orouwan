import Image from "next/image";
import Link from "next/link";

import type { HeroBanner } from "@/types";

interface HeroBannerProps {
  data?: HeroBanner;
}

export default function HeroBanner({ data }: HeroBannerProps) {
  if (!data) return null;
  const imageUrl = data.image?.startsWith("http")
    ? data.image
    : data.image?.startsWith("/")
      ? data.image
      : data.image
        ? `${process.env.NEXT_PUBLIC_IMAGE_DOMAIN || ""}${data.image}`
        : "";

  return (
    <section className="relative w-full h-screen overflow-hidden bg-zinc-950 flex items-center justify-start">
      <Image
        src={imageUrl}
        alt={data.title}
        fill
        className="object-cover"
        priority
        fetchPriority="high"
        loading="eager"
        quality={85}
        sizes="100vw"
      />
      <div className="absolute inset-0 " />
      <div className="absolute inset-0 bg-linear-to-t from-zinc-950/80 via-zinc-900/30 to-transparent" />

      <div className="relative z-10   px-3 h-full flex flex-col justify-end pb-16 md:pb-20 text-white text-left">
        <div className="max-w-md md:max-w-2xl pl-2 md:pl-8">
          <span className="block text-sm md:text-base font-medium tracking-wider mb-3 text-white">
            {data.subtitle}
          </span>
          <h1 className="text-4xl md:text-2xl lg:text-3xl font-bold mb-8 tracking-tight text-white m-0">
            {data.title}
          </h1>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 items-start sm:items-center">
            <Link
              href={data.primaryLink}
              className="inline-block bg-primary text-white text-[13px] font-bold tracking-[0.15em] uppercase px-7 py-3.5 hover:bg-primary/90 transition-colors"
            >
              {data.primaryLabel}
            </Link>
            <Link
              href={data.secondaryLink}
              className="text-white text-[13px] font-medium tracking-wide underline underline-offset-[6px] decoration-1 decoration-white/60 hover:decoration-white transition-colors"
            >
              {data.secondaryLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
