import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import { useSuspenseQuery, useMutation } from "@tanstack/react-query";
import { tripDetailOptions, requestBooking } from "@/api/trips";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/StarRating";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapView } from "@/components/map/MapView";
import { TripStatusBadge } from "@/components/trip/TripStatusBadge";
import { formatPrice, formatTripTime } from "@/lib/format";
import { BadgeCheck, MapPin, Users, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/rides/$rideId")({
  loader: ({ params, context }) =>
    context.queryClient.ensureQueryData(tripDetailOptions(params.rideId)),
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

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function RideDetailContent() {
  const { rideId } = Route.useParams();
  const { data: trip } = useSuspenseQuery(tripDetailOptions(rideId));
  const [requested, setRequested] = useState(false);

  const mutation = useMutation({
    mutationFn: () => requestBooking(trip.id),
    onMutate: () => setRequested(true),
    onError: () => {
      setRequested(false);
      toast.error("Could not send request. Try again.");
    },
    onSuccess: () => toast.success("Request sent"),
  });

  const memberSince = new Date(trip.driver.memberSince).toLocaleDateString(
    "en-US",
    { month: "short", year: "numeric" },
  );

  return (
    <div className="space-y-4 pt-2">
      <MapView height="180px" label="Route preview" />

      <div className="bg-card border border-border rounded-xl p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-brand-light text-brand-dark text-base font-semibold">
              {initials(trip.driver.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold">{trip.driver.name}</span>
              {trip.driver.verified && (
                <BadgeCheck className="h-4 w-4 text-primary" />
              )}
            </div>
            <div className="flex items-center gap-2">
              <StarRating value={trip.driver.avgRating} />
              <span className="text-xs text-muted-foreground">
                ({trip.driver.reviewCount} reviews)
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Member since {memberSince}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Trip details</h2>
          <TripStatusBadge status={trip.status} />
        </div>
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div>
            <div>{trip.origin}</div>
            <div className="text-muted-foreground text-xs">↓</div>
            <div>{trip.destination}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
          <div className="text-center">
            <Clock className="h-4 w-4 mx-auto text-muted-foreground" />
            <p className="text-xs mt-1">{formatTripTime(trip.departureTime)}</p>
          </div>
          <div className="text-center">
            <Users className="h-4 w-4 mx-auto text-muted-foreground" />
            <p className="text-xs mt-1">{trip.seatsLeft} seats left</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-semibold text-brand-dark mt-5">
              {formatPrice(trip.pricePerSeat)}
            </p>
          </div>
        </div>
      </div>

      <Button
        className="w-full h-12"
        disabled={requested || mutation.isPending || trip.seatsLeft === 0}
        onClick={() => mutation.mutate()}
      >
        {requested ? "Requested" : "Request a seat"}
      </Button>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4 pt-2">
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-md" />
    </div>
  );
}

function RideDetailPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <RideDetailContent />
    </Suspense>
  );
}
