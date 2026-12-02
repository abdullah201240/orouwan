"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-black antialiased flex flex-col items-center justify-center px-6 py-24 text-center font-sans">
        <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-zinc-400 mb-4">
          Orouwan
        </p>
        <h1 className="text-3xl md:text-4xl font-light tracking-tight text-black mb-4">
          Something went wrong
        </h1>
        <p className="text-sm text-zinc-500 max-w-md mb-10 leading-relaxed">
          An unexpected error occurred while loading the store. Please try
          refreshing the page.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-8 py-3 bg-black text-white text-xs font-bold tracking-widest uppercase hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-8 py-3 border border-zinc-200 text-black text-xs font-bold tracking-widest uppercase hover:bg-zinc-50 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </body>
    </html>
  );
}
