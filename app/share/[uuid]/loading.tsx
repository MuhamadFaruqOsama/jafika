import { Skeleton } from "@/components/ui/skeleton";

export default function ShareLoading() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="mx-auto w-full md:max-w-2xl rounded-lg border border-gray-200 bg-white p-4 space-y-4">
        <Skeleton className="h-6 w-24 rounded-full bg-gray-200" />
        <Skeleton className="aspect-video w-full rounded-md bg-gray-200" />
        <Skeleton className="h-16 w-full rounded-lg bg-gray-100" />
        <Skeleton className="h-7 w-2/3 bg-gray-200" />
        <Skeleton className="h-16 w-full bg-gray-100" />
        <Skeleton className="h-10 w-full bg-gray-200" />
        <Skeleton className="h-10 w-full bg-gray-200" />
      </div>
    </div>
  );
}
