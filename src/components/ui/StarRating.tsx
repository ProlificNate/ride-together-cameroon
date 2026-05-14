import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  size?: "sm" | "md";
  showNumber?: boolean;
  className?: string;
}

export function StarRating({
  value = 0,
  size = "sm",
  showNumber = true,
  className,
}: StarRatingProps) {
  const px = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const stars = [1, 2, 3, 4, 5];
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="inline-flex">
        {stars.map((s) => {
          const fill = Math.max(0, Math.min(1, value - (s - 1)));
          return (
            <span key={s} className="relative inline-block">
              <Star className={cn(px, "text-muted-foreground/40")} />
              {fill > 0 && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Star
                    className={cn(px, "fill-amber-400 text-amber-400")}
                  />
                </span>
              )}
            </span>
          );
        })}
      </span>
      {showNumber && (
        <span className="text-xs font-medium text-foreground">
          {Number(value || 0).toFixed(1)}
        </span>
      )}
    </span>
  );
}
