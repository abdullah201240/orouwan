export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-15 bg-white border-b border-gray-200" />
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <div className="aspect-[3/4] w-full bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="lg:col-span-5 space-y-5 pt-2">
          <div className="h-7 w-3/4 bg-gray-200 rounded animate-pulse" />
          <div className="h-6 w-32 bg-gray-200 rounded animate-pulse" />
          <div className="h-16 w-full bg-gray-100 rounded animate-pulse" />
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 w-16 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
          <div className="h-12 w-full bg-gray-200 rounded animate-pulse" />
          <div className="h-12 w-full bg-gray-100 rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
}
