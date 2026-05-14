import type { Trip } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/StarRating";
import { TripStatusBadge } from "./TripStatusBadge";
import { formatPrice, formatTripTime } from "@/lib/format";
import { MapPin, Users, Clock, BadgeCheck } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

interface TripCardProps {
  trip: Trip;
  onClick?: () => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TripCard({ trip, onClick }: TripCardProps) {
  const navigate = useNavigate();
  const handleClick = onClick ?? (() => navigate({ to: "/rides/$rideId", params: { rideId: trip.id } }));
  return (
    <button
      type="button"
      onClick={handleClick}
      className="block w-full text-left border border-border rounded-xl p-4 bg-card hover:border-primary/40 transition-colors min-h-[44px]"
    >
      <div className="flex items-start gap-3">
        <Avatar className="h-10 w-10">
          <AvatarImage src={trip.driver.avatarUrl ?? undefined} />
          <AvatarFallback className="bg-brand-light text-brand-dark text-sm font-semibold">
            {initials(trip.driver.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-foreground truncate">
              {trip.driver.name}
            </span>
            {trip.driver.verified && (
              <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
            )}
          </div>
          <StarRating value={trip.driver.avgRating} />
        </div>
        <TripStatusBadge status={trip.status} />
      </div>

      <div className="mt-3 flex items-start gap-2 text-sm">
        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-foreground truncate">{trip.origin}</div>
          <div className="text-muted-foreground text-xs">↓</div>
          <div className="text-foreground truncate">{trip.destination}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
          <Clock className="h-3 w-3" />
          {formatTripTime(trip.departureTime)}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
          <Users className="h-3 w-3" />
          {trip.seatsLeft} {trip.seatsLeft === 1 ? "seat" : "seats"}
        </span>
        <span className="inline-flex items-center rounded-full bg-brand-light px-2.5 py-1 text-xs font-medium text-brand-dark">
          {formatPrice(trip.pricePerSeat)}
        </span>
      </div>
    </button>
  );
}
