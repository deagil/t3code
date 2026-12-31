import { Skeleton } from "~/components/ui/skeleton";

export function Default() {
  return (
    <div className="grid w-56 gap-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}
