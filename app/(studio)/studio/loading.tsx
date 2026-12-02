import { Skeleton } from "@/components/ui/skeleton";

export default function StudioLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-32 bg-gray-200" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <div className="col-span-1 md:col-span-2 border bg-white border-gray-200 p-4 rounded-lg space-y-3">
          <Skeleton className="h-6 w-72 bg-gray-200" />
          <div className="space-y-2 pt-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full bg-gray-100" />
            ))}
          </div>
        </div>
        <div className="col-span-1 space-y-3">
          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-4">
            <Skeleton className="h-14 w-full bg-gray-200" />
            <Skeleton className="h-16 w-full bg-gray-100" />
            <Skeleton className="h-10 w-full bg-gray-200" />
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-4">
            <Skeleton className="h-14 w-full bg-gray-200" />
            <Skeleton className="h-16 w-full bg-gray-100" />
            <Skeleton className="h-10 w-full bg-gray-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
