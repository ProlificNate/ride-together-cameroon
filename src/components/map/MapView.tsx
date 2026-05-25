import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MapViewInner = lazy(() => import("./MapViewInner"));

interface MapViewProps {
  className?: string;
  height?: string;
  label?: string;
  origin?: string;
  destination?: string;
}

export function MapView(props: MapViewProps) {
  return (
    <div
      className={cn(
        "relative w-full rounded-xl overflow-hidden border border-border/60 bg-muted flex flex-col items-center justify-center",
        props.className
      )}
      style={{ height: props.height || "200px" }}
    >
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin mb-2" />
            <span className="text-xs font-medium">Loading Map...</span>
          </div>
        }
      >
        <MapViewInner {...props} />
      </Suspense>
    </div>
  );
}
