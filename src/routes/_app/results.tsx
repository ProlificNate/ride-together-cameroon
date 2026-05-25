import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/lib/supabaseClient";
import { TripCard } from "@/components/trip/TripCard";
import { MapView } from "@/components/map/MapView";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/types";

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

function mapTrip(t: Record<string, unknown>): Trip {
  const driver = (t.driver ?? {}) as Record<string, unknown>;
  return {
    id: t.id as string,
    driverId: t.driver_id as string,
    driver: {
      id: driver.id as string ?? "",
      name: driver.name as string ?? "Driver",
      phone: (driver.phone as string) ?? null,
      carPlate: (driver.car_plate as string) ?? null,
      avatarUrl: (driver.avatar_url as string) ?? null,
      avgRating: (driver.avg_rating as number) ?? 0,
      reviewCount: (driver.review_count as number) ?? 0,
      role: (driver.role as Trip["driver"]["role"]) ?? "driver",
      verified: (driver.verified as boolean) ?? false,
      memberSince: (driver.created_at as string) ?? new Date().toISOString(),
    },
    origin: t.origin as string,
    destination: t.destination as string,
    originCoords: { lat: 0, lng: 0 },
    destinationCoords: { lat: 0, lng: 0 },
    departureTime: t.departure_time as string,
    seatsTotal: t.seats_total as number,
    seatsLeft: t.seats_left as number,
    pricePerSeat: t.price_per_seat as number,
    status: t.status as Trip["status"],
  };
}

function ResultsList() {
  const params = Route.useSearch();
  const navigate = useNavigate();

  const { data: trips } = useSuspenseQuery({
    queryKey: ["trips", "search", params],
    queryFn: async () => {
      let query = supabase
        .from("trips")
        .select("*, driver:profiles!trips_driver_id_fkey(*)")
        .in("status", ["pending", "confirmed"])
        .gt("seats_left", 0);

      if (params.origin) {
        query = query.ilike("origin", `%${params.origin}%`);
      }
      if (params.destination) {
        query = query.ilike("destination", `%${params.destination}%`);
      }
      if (params.date) {
        const datePart = params.date.split("T")[0];
        const todayStr = new Date().toISOString().slice(0, 10);
        
        let startTime = `${datePart}T00:00:00`;
        if (datePart <= todayStr) {
           startTime = new Date().toISOString();
        }
        
        query = query.gte("departure_time", startTime);
      } else {
        query = query.gte("departure_time", new Date().toISOString());
      }

      const { data, error } = await query.order("departure_time", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(mapTrip);
    },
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
  const params = Route.useSearch();
  return (
    <div className="space-y-4 pt-2">
      <MapView height="160px" label="Routes preview" origin={params.origin} destination={params.destination} />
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
