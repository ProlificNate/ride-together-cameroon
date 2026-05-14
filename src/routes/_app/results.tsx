import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { createTripApi } from "@/api/trips";
import { useAxios } from "@/hooks/useAxios";
import { TripCard } from "@/components/trip/TripCard";
import { MapView } from "@/components/map/MapView";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  origin: z.string().default(""),
  destination: z.string().default(""),
  date: z.string().default(""),
});

export const Route = createFileRoute("/_app/results")({
  validateSearch: searchSchema,
  component: ResultsPage,
});

function CardSkeleton() {
  return (
    <div className="border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/4" />
      <div className="flex gap-2">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

function ResultsList() {
  const params = Route.useSearch();
  const navigate = useNavigate();
  const client = useAxios();
  const { data: trips } = useSuspenseQuery({
    queryKey: ["trips", "search", params],
    queryFn: () => createTripApi(client).search(params),
  });

  if (trips.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-muted-foreground mb-4">
          No rides found for this route.
        </p>
        <Button asChild variant="outline">
          <Link to="/search">Try a different route</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {trips.length} {trips.length === 1 ? "ride" : "rides"} found
      </p>
      <div className="space-y-3">
        {trips.map((trip) => (
          <TripCard
            key={trip.id}
            trip={trip}
            onClick={() =>
              navigate({ to: "/rides/$rideId", params: { rideId: trip.id } })
            }
          />
        ))}
      </div>
    </>
  );
}

function ResultsPage() {
  return (
    <div className="space-y-4 pt-2">
      <MapView height="160px" label="Routes preview" />
      <Suspense
        fallback={
          <div className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        <ResultsList />
      </Suspense>
    </div>
  );
}
