export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header placeholder */}
      <div className="h-16 bg-white border-b border-gray-200" />
      
      {/* Page title */}
      <div className="px-4 md:px-8 py-6">
        <div className="h-8 w-32 bg-gray-200 rounded animate-pulse" />
      </div>
      
      <div className="px-4 md:px-8 pb-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart items section */}
        <div className="lg:col-span-2 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-4 p-4 border border-gray-200 rounded-lg">
              {/* Image placeholder */}
              <div className="w-20 h-24 bg-gray-200 rounded animate-pulse" />
              
              {/* Item details */}
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-gray-200 rounded animate-pulse" />
                <div className="h-3 w-1/3 bg-gray-200 rounded animate-pulse" />
              </div>
              
              {/* Price */}
              <div className="h-5 w-16 bg-gray-200 rounded animate-pulse" />
            </div>
          ))}
        </div>
        
        {/* Order summary & form */}
        <div className="space-y-6">
          {/* Form fields */}
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-24 bg-gray-200 rounded animate-pulse" />
                <div className="h-10 w-full bg-gray-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
          
          {/* Order summary */}
          <div className="border-t border-gray-200 pt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
              </div>
            ))}
            <div className="border-t border-gray-200 pt-3 flex justify-between">
              <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
              <div className="h-5 w-20 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
          
          {/* Submit button */}
          <div className="h-12 w-full bg-gray-300 rounded-lg animate-pulse" />
        </div>
      </div>
    </div>
  );
}
