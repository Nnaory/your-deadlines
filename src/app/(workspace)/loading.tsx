import { PageSkeleton } from "@/components/ui/skeleton";

/**
 * Suspense boundary below the shared workspace layout. Without it, client
 * navigations between workspace pages block on data (the layout's own
 * boundary is above the part that re-renders). Cache Components validation
 * reports this in development.
 */
export default function Loading() {
  return <PageSkeleton />;
}
