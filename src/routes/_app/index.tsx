import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Search, Car } from "lucide-react";

export const Route = createFileRoute("/_app/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="space-y-6 pt-2">
      <p className="text-center text-muted-foreground text-sm">
        Share the ride. Share the cost.
      </p>

      <section className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Search className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Find a ride</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Search rides from people heading the same way as you.
        </p>
        <Button asChild className="w-full h-11">
          <Link to="/search">Search rides</Link>
        </Button>
      </section>

      <Separator />

      <section className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-2">
          <Car className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Offer seats</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Driving anyway? Earn back fuel by sharing empty seats.
        </p>
        <Button asChild variant="outline" className="w-full h-11">
          <Link to="/driver/post">Post a trip</Link>
        </Button>
      </section>
    </div>
  );
}
