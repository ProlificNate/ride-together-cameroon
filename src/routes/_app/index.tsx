import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Car } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabaseClient";
import { TripCard } from "@/components/trip/TripCard";
import type { Trip } from "@/types";
import { authStore } from "@/store/authStore";

export const Route = createFileRoute("/_app/")({
  component: HomePage,
});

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

function RecentTrips() {
  const { data: trips, isLoading } = useQuery({
    queryKey: ["trips", "upcoming"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trips")
        .select("*, driver:profiles!trips_driver_id_fkey(*)")
        .in("status", ["pending", "confirmed"])
        .gt("seats_left", 0)
        .gte("departure_time", new Date().toISOString())
        .order("departure_time", { ascending: true })
        .limit(5);
      if (error) throw error;
      return (data ?? []).map(mapTrip);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    );
  }

  if (!trips || trips.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        No upcoming trips yet. Be the first to post one!
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {trips.map((trip) => (
        <TripCard key={trip.id} trip={trip} />
      ))}
    </div>
  );
}

function HomePage() {
  const role = authStore((s) => s.role);

  return (
    <div className="space-y-6 pt-2 pb-4">
      <p className="text-center text-muted-foreground text-sm">
        Share the ride. Share the cost.
      </p>

      <div className={`grid gap-3 ${role === "rider" ? "grid-cols-1" : "grid-cols-2"}`}>
        <section className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-sm">Find a ride</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Search rides going your way.
          </p>
          <Button asChild className="w-full h-9 text-sm">
            <Link to="/search">Search</Link>
          </Button>
        </section>

        {role !== "rider" && (
          <section className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Car className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Offer seats</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Earn back fuel costs.
            </p>
            <Button asChild variant="outline" className="w-full h-9 text-sm">
              <Link to="/driver/post">Post trip</Link>
            </Button>
          </section>
        )}
      </div>

      <Separator />

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Upcoming rides</h2>
          <Link to="/results" className="text-xs text-primary font-medium">
            See all
          </Link>
        </div>
        <RecentTrips />
      </section>
    </div>
  );
}
