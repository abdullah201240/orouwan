export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-15 bg-white border-b border-gray-200" />
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-6">
        <div className="h-8 w-56 bg-gray-200 rounded mx-auto animate-pulse" />
        <div className="h-4 w-80 max-w-full bg-gray-100 rounded mx-auto animate-pulse" />
        <div className="space-y-4 pt-4">
          <div className="h-11 w-full bg-gray-200 rounded animate-pulse" />
          <div className="h-11 w-full bg-gray-200 rounded animate-pulse" />
          <div className="h-11 w-full bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
    </div>
  );
}
