export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header placeholder */}
      <div className="h-16 bg-white border-b border-gray-200" />
      
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Search bar & title */}
        <div className="mb-8 space-y-4">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="h-12 w-full bg-gray-100 rounded-lg animate-pulse" />
        </div>
        
        {/* Search results */}
        <div className="space-y-8">
          {/* Categories section */}
          <div>
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-4" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded animate-pulse" />
              ))}
            </div>
          </div>
          
          {/* Products section */}
          <div>
            <div className="h-6 w-40 bg-gray-200 rounded animate-pulse mb-4" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  {/* Image placeholder */}
                  <div className="aspect-3/4 bg-gray-200 rounded animate-pulse" />
                  
                  {/* Product info */}
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-gray-200 rounded animate-pulse" />
                    <div className="h-3 w-24 bg-gray-200 rounded animate-pulse" />
                    <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
