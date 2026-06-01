import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { TripCard } from "@/components/trip/TripCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CalendarX } from "lucide-react";
import type { Trip } from "@/types";

export const Route = createFileRoute("/_app/bookings")({
  component: BookingsPage,
});

interface BookingRow {
  id: string;
  status: string;
  trip: Record<string, unknown>;
}

function mapTrip(t: Record<string, unknown>): Trip {
  const d = (t.driver ?? {}) as Record<string, unknown>;
  return {
    id: t.id as string,
    driverId: t.driver_id as string,
    driver: {
      id: (d.id as string) ?? "",
      name: (d.name as string) ?? "Driver",
      phone: (d.phone as string) ?? null,
      carPlate: (d.car_plate as string) ?? null,
      avatarUrl: (d.avatar_url as string) ?? null,
      avgRating: (d.avg_rating as number) ?? 0,
      reviewCount: (d.review_count as number) ?? 0,
      role: (d.role as Trip["driver"]["role"]) ?? "driver",
      verified: (d.verified as boolean) ?? false,
      memberSince: (d.created_at as string) ?? new Date().toISOString(),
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

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <CalendarX className="h-8 w-8 mx-auto mb-2 opacity-30" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

function BookingsList() {
  const { getToken, userId } = useAuth();

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["bookings", "mine", userId],
    queryFn: async () => {
      if (!userId) return [];
      const token = await getToken({ template: "supabase" });
      if (!token) return [];
      const { data, error } = await supabaseWithToken(token)
        .from("bookings")
        .select(`
          id, status,
          trip:trips!bookings_trip_id_fkey(
            *, driver:profiles!trips_driver_id_fkey(*)
          )
        `)
        .eq("rider_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BookingRow[];
    },
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  const pending = bookings.filter((b) => {
    if (b.status !== "pending") return false;
    const depTime = new Date(b.trip.departure_time as string).getTime();
    return depTime >= startOfToday;
  });

  const confirmed = bookings.filter((b) => {
    if (b.status !== "confirmed") return false;
    const depTime = new Date(b.trip.departure_time as string).getTime();
    return depTime >= startOfToday;
  });

  const past = bookings.filter((b) => {
    if (["completed", "cancelled", "declined"].includes(b.status)) return true;
    const depTime = new Date(b.trip.departure_time as string).getTime();
    return depTime < startOfToday;
  });

  const renderList = (list: BookingRow[], emptyMsg: string) => {
    if (list.length === 0) return <EmptyState message={emptyMsg} />;
    return (
      <div className="space-y-3">
        {list.map((b) => (
          <TripCard key={b.id} trip={mapTrip(b.trip)} />
        ))}
      </div>
    );
  };

  return (
    <Tabs defaultValue="pending" className="w-full">
      <TabsList className="grid w-full grid-cols-3 mb-4">
        <TabsTrigger value="pending">
          Pending{pending.length > 0 && ` (${pending.length})`}
        </TabsTrigger>
        <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
      </TabsList>
      <TabsContent value="pending">
        {renderList(pending, "No pending requests")}
      </TabsContent>
      <TabsContent value="confirmed">
        {renderList(confirmed, "No confirmed trips")}
      </TabsContent>
      <TabsContent value="past">
        {renderList(past, "No past trips")}
      </TabsContent>
    </Tabs>
  );
}

function BookingsPage() {
  return (
    <div className="pt-2">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">My Rides</h1>
        <Link to="/search" className="text-sm text-primary font-medium">
          Find a ride
        </Link>
      </div>
      <Suspense fallback={
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      }>
        <BookingsList />
      </Suspense>
    </div>
  );
}
