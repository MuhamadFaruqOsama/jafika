import { Skeleton } from "@/components/ui/skeleton";

export default function SoalLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-28 bg-gray-200" />
      <div className="flex justify-end">
        <Skeleton className="h-10 w-36 bg-gray-200" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 mt-5">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-white border border-gray-200 p-3 rounded-lg space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton className="h-6 w-24 rounded-full bg-gray-200" />
              <Skeleton className="h-8 w-8 rounded-md bg-gray-100" />
            </div>
            <Skeleton className="aspect-video w-full rounded-md bg-gray-200" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16 rounded-md bg-gray-200" />
              <Skeleton className="h-6 w-16 rounded-md bg-gray-200" />
            </div>
            <Skeleton className="h-6 w-3/4 bg-gray-200" />
            <Skeleton className="h-4 w-full bg-gray-100" />
            <Skeleton className="h-10 w-full rounded-md bg-gray-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
