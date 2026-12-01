export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header placeholder */}
      <div className="h-16 bg-white border-b border-gray-200" />
      
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        {/* Page title */}
        <div className="mb-6">
          <div className="h-8 w-40 bg-gray-200 rounded animate-pulse" />
        </div>
        
        {/* Orders list */}
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg p-6 shadow-sm space-y-4">
              {/* Order header */}
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="h-5 w-48 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
                </div>
                <div className="space-y-2 text-right">
                  <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                </div>
              </div>
              
              {/* Order items */}
              <div className="border-t border-gray-200 pt-4">
                <div className="flex gap-4">
                  {Array.from({ length: 2 }).map((_, j) => (
                    <div key={j} className="flex gap-3 flex-1">
                      <div className="w-16 h-16 bg-gray-200 rounded animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
                        <div className="h-3 w-1/2 bg-gray-200 rounded animate-pulse" />
                        <div className="h-3 w-1/3 bg-gray-200 rounded animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Order footer */}
              <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
                <div className="h-4 w-40 bg-gray-200 rounded animate-pulse" />
                <div className="flex gap-2">
                  <div className="h-9 w-24 bg-gray-200 rounded animate-pulse" />
                  <div className="h-9 w-24 bg-gray-200 rounded animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
