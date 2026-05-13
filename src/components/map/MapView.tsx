import { cn } from "@/lib/utils";
import { MapPin } from "lucide-react";

interface MapViewProps {
  className?: string;
  markers?: Array<{ lat: number; lng: number; label?: string }>;
  height?: string;
  label?: string;
}

export function MapView({
  className,
  height = "200px",
  label = "Map loads here (Google Maps — Turn 2)",
}: MapViewProps) {
  return (
    <div
      className={cn(
        "w-full rounded-xl bg-muted border border-border/60 flex items-center justify-center text-muted-foreground text-xs",
        className,
      )}
      style={{ height }}
    >
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4" />
        {label}
      </div>
    </div>
  );
}
