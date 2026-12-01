export default function Loading() {
  return (
    <div className="min-h-screen">
      {/* Header placeholder */}
      <div className="h-15 bg-white border-b border-gray-200" />
      
      {/* Collection heading placeholder */}
      <div className="px-4 md:px-8 pt-7 pb-4">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="mt-2 h-4 w-32 bg-gray-200 rounded animate-pulse" />
      </div>
      
      {/* Filter pills placeholder */}
      <div className="border-b border-gray-200">
        <div className="px-4 md:px-8 py-3 flex gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-5 w-20 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
      
      {/* Grid header placeholder */}
      <div className="px-4 py-4 flex justify-between border-b border-gray-200">
        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
      </div>
      
      {/* Product grid placeholder */}
      <div className="px-0 py-6 grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="px-2">
            {/* Image placeholder */}
            <div className="aspect-3/4 bg-gray-200 rounded animate-pulse" />
            {/* Product info placeholder */}
            <div className="mt-3 pl-2 pr-2">
              <div className="h-4 w-full bg-gray-200 rounded animate-pulse" />
              <div className="mt-2 h-3 w-24 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
