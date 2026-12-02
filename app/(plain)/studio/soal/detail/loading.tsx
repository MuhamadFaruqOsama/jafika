import { Skeleton } from "@/components/ui/skeleton";

export default function SoalDetailLoading() {
  return (
    <div className="mt-5 pb-20 space-y-3">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="col-span-1 bg-white p-3 border border-gray-200 rounded-md lg:col-span-3 space-y-4">
          <Skeleton className="h-7 w-28 rounded-full bg-gray-200" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <Skeleton className="aspect-video w-full rounded-md bg-gray-200" />
              <Skeleton className="h-16 w-full rounded-lg bg-gray-100" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-7 w-3/4 bg-gray-200" />
              <Skeleton className="h-16 w-full bg-gray-100" />
              <Skeleton className="h-10 w-32 bg-gray-100" />
              <Skeleton className="h-10 w-28 bg-gray-100" />
            </div>
          </div>
        </div>
        <div className="col-span-1 bg-white p-3 border border-gray-200 rounded-md flex flex-col items-center justify-center gap-3">
          <Skeleton className="h-60 w-60 bg-gray-200" />
          <Skeleton className="h-9 w-full bg-gray-200" />
        </div>
      </div>
      <div className="bg-white border border-gray-200 p-3 rounded-md space-y-4">
        <Skeleton className="h-7 w-44 rounded-full bg-gray-200" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Skeleton className="h-20 w-full rounded-md bg-gray-100" />
          <Skeleton className="h-20 w-full rounded-md bg-gray-100" />
          <Skeleton className="h-20 w-full rounded-md bg-gray-100" />
        </div>
        <Skeleton className="h-48 w-full rounded-md bg-gray-100" />
      </div>
    </div>
  );
}
