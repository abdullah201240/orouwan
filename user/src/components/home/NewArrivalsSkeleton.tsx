export default function NewArrivalsSkeleton() {
  return (
    <section className="py-4 bg-white relative overflow-hidden">
      <div className="w-full">
        <div className="mb-4">
          <div className="max-w-2xl mx-auto">
            {/* Title Skeleton */}
            <div className="h-6 w-32 bg-zinc-100 animate-pulse rounded" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-px gap-y-8 md:gap-y-8">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex flex-col h-full animate-pulse px-2">
              {/* Image Aspect Box Skeleton */}
              <div className="relative aspect-3/4 mb-4 w-full bg-zinc-100 overflow-hidden" />
              
              {/* Text Skeletons */}
              <div className="space-y-2 px-1">
                <div className="h-4 w-3/4 bg-zinc-100 rounded" />
                <div className="h-4 w-1/4 bg-zinc-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
