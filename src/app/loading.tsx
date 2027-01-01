import { Loading, Skeleton } from "./ui";
export default function PageLoading() {
  return <div className="space-y-5"><Skeleton className="h-8 w-56" /><Loading cards={4} rows={7} /></div>;
}
