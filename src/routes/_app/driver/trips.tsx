import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { TripCard } from "@/components/trip/TripCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { Trip } from "@/types";

export const Route = createFileRoute("/_app/driver/trips")({
  component: DriverTripsPage,
});

function mapTrip(t: Record<string, unknown>): Trip {
  return {
    id: t.id as string,
    driverId: t.driver_id as string,
    driver: (t.driver ?? {}) as Trip["driver"],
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

function TripsList() {
  const { getToken, userId } = useAuth();

  const { data: trips } = useSuspenseQuery({
    queryKey: ["trips", "mine", userId],
    queryFn: async () => {
      const token = await getToken({ template: "supabase" });
      if (!token || !userId) return [];
      const { data, error } = await supabaseWithToken(token)
        .from("trips")
        .select("*, driver:profiles!trips_driver_id_fkey(*)")
        .eq("driver_id", userId)
        .order("departure_time", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(mapTrip);
    },
  });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTomorrow = startOfToday + 24 * 60 * 60 * 1000;

  const upcoming = trips.filter((t) => {
    if (t.status === "completed" || t.status === "cancelled") return false;
    const depTime = new Date(t.departureTime).getTime();
    return depTime >= startOfTomorrow;
  });

  const active = trips.filter((t) => {
    if (t.status === "completed" || t.status === "cancelled") return false;
    const depTime = new Date(t.departureTime).getTime();
    return depTime >= startOfToday && depTime < startOfTomorrow;
  });

  const past = trips.filter((t) => {
    if (t.status === "completed" || t.status === "cancelled") return true;
    const depTime = new Date(t.departureTime).getTime();
    return depTime < startOfToday;
  });

  const renderList = (list: Trip[], emptyMsg: string) =>
    list.length === 0 ? (
      <div className="text-center py-12 text-sm text-muted-foreground">{emptyMsg}</div>
    ) : (
      <div className="space-y-3">
        {list.map((t) => <TripCard key={t.id} trip={t} />)}
      </div>
    );

  return (
    <Tabs defaultValue="upcoming" className="w-full">
      <TabsList className="grid w-full grid-cols-3 mb-4">
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="active">Active</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
      </TabsList>
      <TabsContent value="upcoming">{renderList(upcoming, "No upcoming trips")}</TabsContent>
      <TabsContent value="active">{renderList(active, "No active trips")}</TabsContent>
      <TabsContent value="past">{renderList(past, "No past trips")}</TabsContent>
    </Tabs>
  );
}

function DriverTripsPage() {
  return (
    <div className="pt-2">
      <h1 className="text-2xl font-bold mb-4">My Trips</h1>
      <Suspense fallback={<div className="space-y-3"><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div>}>
        <TripsList />
      </Suspense>
    </div>
  );
}
