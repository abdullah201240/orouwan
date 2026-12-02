import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-zinc-400 mb-4">
        404
      </p>
      <h1 className="font-serif text-3xl md:text-5xl font-light tracking-tight text-black mb-4">
        Page Not Found
      </h1>
      <p className="text-sm text-zinc-500 max-w-md mb-10 leading-relaxed">
        The page you are looking for may have been moved, removed, or does not
        exist.
      </p>
      <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto">
        <Link
          href="/collections/all"
          className="w-full sm:w-auto px-8 py-3 bg-primary text-white text-xs font-bold tracking-widest uppercase hover:bg-primary/90 transition-colors"
        >
          Shop All Collections
        </Link>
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
