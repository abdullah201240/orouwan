"use client";

import Image from "next/image";

interface LogoProps {
  className?: string;
}

export default function Logo({ className }: LogoProps) {
  return (
    <div className={`relative w-full h-full ${className || ""}`}>
      <Image
        src="/Logo-01.png"
        alt="Orouwan"
        fill
        sizes="(max-width: 768px) 189px, 227px"
        className="object-contain"
        priority
      />
    </div>
  );
}
