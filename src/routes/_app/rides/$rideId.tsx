import { createFileRoute, useRouter, useNavigate } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import { useSuspenseQuery, useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { getReviewsByDriverId, reviewKeys } from "@/api/trips";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/StarRating";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapView } from "@/components/map/MapView";
import { TripStatusBadge } from "@/components/trip/TripStatusBadge";
import { formatPrice, formatTripTime } from "@/lib/format";
import {
  MapPin, Users, ShieldCheck, MessageCircle,
  Star, CheckCircle, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import type { Trip, Review } from "@/types";

export const Route = createFileRoute("/_app/rides/$rideId")({
  errorComponent: ({ error }) => {
    const router = useRouter();
    return (
      <div className="text-center py-12">
        <p className="text-sm text-muted-foreground mb-3">{error.message}</p>
        <Button onClick={() => router.invalidate()}>Try again</Button>
      </div>
    );
  },
  component: RideDetailPage,
});

// ─── helpers ────────────────────────────────────────────────────────────────

function avatarInitials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

function mapRow(t: Record<string, unknown>): Trip {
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

// ─── reviews section ─────────────────────────────────────────────────────────

function ReviewCard({ review }: { review: Review }) {
  const initials = avatarInitials(review.reviewee.name);
  return (
    <div className="border border-border rounded-xl p-4 mb-3">
      <div className="flex items-center gap-3 mb-2">
        <Avatar className="h-9 w-9">
          <AvatarImage src={review.reviewee.avatarUrl ?? undefined} />
          <AvatarFallback className="bg-brand-light text-brand-dark text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-tight">{review.reviewee.name}</p>
          <p className="text-xs text-muted-foreground">{formatTripTime(review.createdAt)}</p>
        </div>
        <StarRating value={review.rating} size="sm" showNumber={false} />
      </div>
      {review.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {review.tags.map((tag) => (
            <span key={tag} className="bg-muted rounded-full px-2 py-0.5 text-xs">
              {tag}
            </span>
          ))}
        </div>
      )}
      {review.comment && (
        <p className="text-sm text-muted-foreground leading-snug">{review.comment}</p>
      )}
    </div>
  );
}

function ReviewSkeleton() {
  return (
    <div className="border border-border rounded-xl p-4 mb-3 space-y-2">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-full" />
        <div className="space-y-1 flex-1">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  );
}

function ReviewsSection({ driverId, reviewCount }: { driverId: string; reviewCount: number }) {
  const { data: reviews, isLoading, isError } = useQuery({
    queryKey: reviewKeys.byDriver(driverId),
    queryFn: () => getReviewsByDriverId(driverId),
  });

  return (
    <section className="px-4 pb-4">
      <h2 className="font-semibold text-base mb-3">
        Reviews{" "}
        <span className="text-muted-foreground font-normal text-sm">({reviewCount})</span>
      </h2>

      {isLoading && (
        <>
          <ReviewSkeleton />
          <ReviewSkeleton />
          <ReviewSkeleton />
        </>
      )}

      {isError && (
        <p className="text-sm text-muted-foreground text-center py-6">
          Could not load reviews.
        </p>
      )}

      {reviews && reviews.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Star className="h-8 w-8 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No reviews yet</p>
        </div>
      )}

      {reviews && reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
    </section>
  );
}

// ─── detail row ──────────────────────────────────────────────────────────────

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <div className="flex justify-between py-2.5">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-medium text-right max-w-[55%]">{value}</span>
      </div>
      <div className="border-t border-border/60" />
    </>
  );
}

// ─── main content ────────────────────────────────────────────────────────────

function RideDetailContent() {
  const { rideId } = Route.useParams();
  const { getToken, userId } = useAuth();
  const navigate = useNavigate();
  const [bookingState, setBookingState] = useState<"idle" | "pending" | "done">("idle");

  const { data: trip } = useSuspenseQuery({
    queryKey: ["trips", "detail", rideId],
    queryFn: async () => {
      const token = await getToken({ template: "supabase" });
      const client = token ? supabaseWithToken(token) : (await import("@/lib/supabaseClient")).supabase;
      const { data, error } = await client
        .from("trips")
        .select("*, driver:profiles!trips_driver_id_fkey(*)")
        .eq("id", rideId)
        .single();
      if (error) throw new Error(error.message);
      return mapRow(data as Record<string, unknown>);
    },
  });

  const requestMutation = useMutation({
    mutationFn: async () => {
      const token = await getToken({ template: "supabase" });
      if (!token || !userId) throw new Error("Not authenticated");
      const { error } = await supabaseWithToken(token)
        .from("bookings")
        .insert({ trip_id: trip.id, rider_id: userId, status: "pending" });
      if (error) throw error;
    },
    onMutate: () => setBookingState("pending"),
    onSuccess: () => {
      setBookingState("done");
      toast.success("Request sent!");
    },
    onError: (err: any) => {
      setBookingState("idle");
      console.error(err);
      toast.error(err.message || "Could not send request. Try again.");
    },
  });

  const memberSince = new Date(trip.driver.memberSince).toLocaleDateString("en-US", {
    month: "short", year: "numeric",
  });

  const isFull = trip.seatsLeft === 0;
  const buttonDisabled = isFull || bookingState !== "idle" || trip.driverId === userId;

  const buttonLabel = () => {
    if (isFull) return "Trip is full";
    if (bookingState === "pending") return "Requesting…";
    if (bookingState === "done") return "Requested";
    if (trip.driverId === userId) return "Your trip";
    return "Request a seat";
  };

  return (
    <div className="pb-28">
      {/* 1. Map strip — bleeds to screen edges */}
      <div className="-mx-4 -mt-3">
        <MapView height="220px" label="Route preview" origin={trip.origin} destination={trip.destination} />
      </div>

      {/* 2. Floating trip summary card */}
      <div className="mx-4 -mt-6 bg-card border border-border rounded-2xl shadow-md p-4 space-y-3 relative z-10">
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <div>
            <p className="font-bold text-base leading-tight">{trip.origin}</p>
            <p className="text-xs text-muted-foreground my-0.5">↓</p>
            <p className="font-bold text-base leading-tight">{trip.destination}</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{formatTripTime(trip.departureTime)}</p>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 bg-muted rounded-full px-2.5 py-1 text-xs font-medium">
            <Users className="h-3.5 w-3.5" />
            {trip.seatsLeft} seat{trip.seatsLeft !== 1 ? "s" : ""} left
          </span>
          <span className="inline-flex items-center gap-1 bg-muted rounded-full px-2.5 py-1 text-xs font-medium">
            {formatPrice(trip.pricePerSeat)}
          </span>
          <TripStatusBadge status={trip.status} />
        </div>
      </div>

      {/* 3. Driver card */}
      <section className="px-4 mt-5">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <Avatar className="h-16 w-16">
              <AvatarImage src={trip.driver.avatarUrl ?? undefined} />
              <AvatarFallback className="bg-brand-light text-brand-dark text-lg font-bold">
                {avatarInitials(trip.driver.name)}
              </AvatarFallback>
            </Avatar>
            {trip.driver.verified && (
              <ShieldCheck className="h-5 w-5 text-primary absolute bottom-0 right-0 bg-background rounded-full" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold">{trip.driver.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <StarRating value={trip.driver.avgRating} size="md" showNumber={false} />
              <span className="text-sm text-muted-foreground">
                {Number(trip.driver.avgRating || 0).toFixed(1)} ({trip.driver.reviewCount} reviews)
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">Member since {memberSince}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full h-11 mt-3 gap-2"
          onClick={() => navigate({ to: "/profile/$userId", params: { userId: trip.driverId } })}
        >
          <MessageCircle className="h-4 w-4" />
          Message driver
        </Button>
      </section>

      {/* 4. Trip details */}
      <section className="px-4 mt-5">
        <h2 className="font-semibold text-base mb-1">Trip details</h2>
        <DetailRow label="Departure" value={formatTripTime(trip.departureTime)} />
        <DetailRow label="Pickup point" value={trip.origin} />
        <DetailRow label="Drop-off" value={trip.destination} />
        <DetailRow label="Available seats" value={String(trip.seatsLeft)} />
        <DetailRow label="Price per seat" value={formatPrice(trip.pricePerSeat)} />
        <DetailRow label="Total for 1 seat" value={formatPrice(trip.pricePerSeat)} />
      </section>

      {/* 5. Reviews */}
      <div className="mt-5">
        <ReviewsSection driverId={trip.driverId} reviewCount={trip.driver.reviewCount} />
      </div>

      {/* 6. Sticky bottom bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-background border-t border-border/40 px-4 py-3 flex items-center justify-between max-w-md mx-auto">
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold">{formatPrice(trip.pricePerSeat)}</span>
          <span className="text-sm text-muted-foreground">/ seat</span>
        </div>
        <Button
          className="min-w-[140px] h-11 gap-2"
          disabled={buttonDisabled}
          onClick={() => requestMutation.mutate()}
        >
          {bookingState === "pending" && <Loader2 className="h-4 w-4 animate-spin" />}
          {bookingState === "done" && <CheckCircle className="h-4 w-4" />}
          {buttonLabel()}
        </Button>
      </div>
    </div>
  );
}

// ─── skeleton ────────────────────────────────────────────────────────────────

function DetailSkeleton() {
  return (
    <div className="pb-28">
      <div className="-mx-4 -mt-3">
        <Skeleton className="h-[220px] w-full rounded-none" />
      </div>
      <div className="mx-4 -mt-6 rounded-2xl shadow-md border border-border bg-card p-4 space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-full" />
      </div>
      <div className="px-4 mt-5 space-y-3">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-11 w-full rounded-md" />
      </div>
      <div className="px-4 mt-5 space-y-2">
        {[1,2,3,4,5,6].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
      </div>
    </div>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────

function RideDetailPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <RideDetailContent />
    </Suspense>
  );
}
