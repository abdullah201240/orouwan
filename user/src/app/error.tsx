"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-zinc-400 mb-4">
        Something went wrong
      </p>
      <h1 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-black mb-4">
        We encountered an unexpected error
      </h1>
      <p className="text-sm text-zinc-500 max-w-md mb-10 leading-relaxed">
        Please try again or return to the homepage while we work to keep your
        experience seamless.
      </p>
      <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto">
        <button
          type="button"
          onClick={() => reset()}
          className="w-full sm:w-auto px-8 py-3 bg-primary text-white text-xs font-bold tracking-widest uppercase hover:bg-primary/90 transition-colors cursor-pointer"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="w-full sm:w-auto px-8 py-3 border border-zinc-200 text-black text-xs font-bold tracking-widest uppercase hover:bg-zinc-50 transition-colors"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
