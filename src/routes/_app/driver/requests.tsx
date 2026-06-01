import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Suspense, useState, useEffect } from "react";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { supabase, supabaseWithToken } from "@/lib/supabaseClient";
import type { Booking } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/StarRating";
import { Button } from "@/components/ui/button";
import { TripStatusBadge } from "@/components/trip/TripStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTripTime } from "@/lib/format";
import { formatDistanceToNow } from "date-fns";
import { BadgeCheck, ChevronDown, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/driver/requests")({
  errorComponent: ({ error }) => {
    const router = useRouter();
    return (
      <div className="text-center py-12">
        <p className="text-sm text-muted-foreground mb-3">{error.message}</p>
        <Button onClick={() => router.invalidate()}>Try again</Button>
      </div>
    );
  },
  component: ManageRequestsPage,
});

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

interface RequestRowProps {
  booking: Booking;
  onResolved: (id: string, status: "confirmed" | "declined") => void;
}

function RequestRow({ booking, onResolved }: RequestRowProps) {
  const { getToken } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [status, setStatus] = useState<"pending" | "confirmed" | "declined">(
    "pending",
  );

  const mutation = useMutation({
    mutationFn: async (action: "accept" | "decline") => {
      const token = await getToken({ template: "supabase" });
      if (!token) throw new Error("Not authenticated");
      
      const newStatus = action === "accept" ? "confirmed" : "declined";
      const { error } = await supabaseWithToken(token)
        .from("bookings")
        .update({ status: newStatus })
        .eq("id", booking.id);
      
      if (error) throw error;
      
      // If accepted, decrement seats_left on the trip
      if (action === "accept") {
        const { data: tripData } = await supabaseWithToken(token)
          .from("trips")
          .select("seats_left")
          .eq("id", booking.tripId)
          .single();
          
        if (tripData && tripData.seats_left > 0) {
          const { error: updateError } = await supabaseWithToken(token)
            .from("trips")
            .update({ seats_left: tripData.seats_left - 1 })
            .eq("id", booking.tripId);
          if (updateError) console.error("Could not decrement seats:", updateError);
        }
      }
    },
    onMutate: (action) => {
      setStatus(action === "accept" ? "confirmed" : "declined");
      if (action === "decline") {
        setTimeout(() => setHidden(true), 300);
      }
    },
    onSuccess: (_data, action) => {
      onResolved(booking.id, action === "accept" ? "confirmed" : "declined");
    },
    onError: () => {
      setStatus("pending");
      setHidden(false);
      toast.error("Action failed. Try again.");
    },
  });

  if (hidden) return null;

  return (
    <div
      className={cn(
        "border border-border rounded-xl p-3 transition-opacity duration-300",
        status === "declined" && "opacity-0",
      )}
    >
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          <AvatarImage src={booking.rider.avatarUrl ?? undefined} />
          <AvatarFallback className="bg-brand-light text-brand-dark text-sm font-semibold">
            {initials(booking.rider.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-sm">{booking.rider.name}</span>
            {booking.rider.verified && (
              <BadgeCheck className="h-4 w-4 text-primary" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <StarRating value={booking.rider.avgRating} />
            <span className="text-xs text-muted-foreground">
              · {formatDistanceToNow(new Date(booking.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        {status === "confirmed" && <TripStatusBadge status="confirmed" />}
      </div>

      {status === "pending" && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Button
            variant="outline"
            className="h-10"
            onClick={() => mutation.mutate("decline")}
            disabled={mutation.isPending}
          >
            Decline
          </Button>
          <Button
            className="h-10"
            onClick={() => mutation.mutate("accept")}
            disabled={mutation.isPending}
          >
            Accept
          </Button>
        </div>
      )}
    </div>
  );
}

function mapBooking(b: Record<string, any>): Booking {
  const trip = b.trip;
  const rider = b.rider;
  return {
    id: b.id,
    tripId: b.trip_id,
    riderId: b.rider_id,
    status: b.status,
    createdAt: b.created_at,
    trip: {
      id: trip.id,
      driverId: trip.driver_id,
      origin: trip.origin,
      destination: trip.destination,
      departureTime: trip.departure_time,
      seatsTotal: trip.seats_total,
      seatsLeft: trip.seats_left,
      pricePerSeat: trip.price_per_seat,
      status: trip.status,
    } as any,
    rider: {
      id: rider.id,
      name: rider.name,
      avatarUrl: rider.avatar_url,
      avgRating: rider.avg_rating,
      reviewCount: rider.review_count,
      verified: rider.verified,
    } as any
  };
}

function RequestsList() {
  const { getToken, userId } = useAuth();
  const { data: bookings } = useSuspenseQuery({
    queryKey: ["trips", "pending-requests", userId],
    queryFn: async () => {
      const token = await getToken({ template: "supabase" });
      if (!token || !userId) return [];
      
      const { data, error } = await supabaseWithToken(token)
        .from("bookings")
        .select(`
          *,
          trip:trips!inner(*),
          rider:profiles!bookings_rider_id_fkey(*)
        `)
        .eq("status", "pending")
        .eq("trip.driver_id", userId);
      
      if (error) throw error;
      const validBookings = (data ?? []).filter(b => b.trip && b.rider);
      return validBookings.map(mapBooking);
    },
  });
  
  const queryClient = useQueryClient();
  const [resolved, setResolved] = useState<Record<string, "confirmed" | "declined">>({});

  // ── Realtime: auto-refresh when new bookings arrive ────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("driver-inbox-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["trips", "pending-requests"] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const handleResolved = (id: string, status: "confirmed" | "declined") => {
    setResolved((r) => ({ ...r, [id]: status }));
    queryClient.invalidateQueries({ queryKey: ["trips", "pending-requests"] });
  };

  const visiblePending = bookings.filter(
    (b) => !resolved[b.id] || resolved[b.id] === "confirmed",
  );

  if (bookings.length === 0) {
    return (
      <div className="text-center py-16">
        <Inbox className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground">No pending requests</p>
      </div>
    );
  }

  const groups = new Map<string, Booking[]>();
  for (const b of visiblePending) {
    const arr = groups.get(b.tripId) ?? [];
    arr.push(b);
    groups.set(b.tripId, arr);
  }

  return (
    <div className="space-y-4">
      {Array.from(groups.entries()).map(([tripId, items]) => (
        <TripGroup key={tripId} items={items} onResolved={handleResolved} />
      ))}
    </div>
  );
}

function TripGroup({
  items,
  onResolved,
}: {
  items: Booking[];
  onResolved: (id: string, status: "confirmed" | "declined") => void;
}) {
  const [open, setOpen] = useState(true);
  const trip = items[0].trip;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-left mb-2 min-h-[44px]"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">
            {trip.origin} → {trip.destination}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatTripTime(trip.departureTime)} · {items.length}{" "}
            {items.length === 1 ? "request" : "requests"}
          </p>
        </div>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")}
        />
      </button>
      {open && (
        <div className="space-y-2">
          {items.map((b) => (
            <RequestRow key={b.id} booking={b} onResolved={onResolved} />
          ))}
        </div>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

function ManageRequestsPage() {
  return (
    <div className="pt-2">
      <Suspense fallback={<ListSkeleton />}>
        <RequestsList />
      </Suspense>
    </div>
  );
}
