import type { Trip } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_CLASSES: Record<Trip["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  active: "bg-brand-light text-brand-dark",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-red-100 text-red-800",
};

const LABEL: Record<Trip["status"], string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function TripStatusBadge({ status }: { status: Trip["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_CLASSES[status],
      )}
    >
      {LABEL[status]}
    </span>
  );
}
