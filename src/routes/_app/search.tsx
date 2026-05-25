import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapView } from "@/components/map/MapView";
import { MapPin } from "lucide-react";

const now = new Date();
const defaultDate = new Date().toISOString().slice(0, 10);
const defaultTime = `${String((now.getHours() + 1) % 24).padStart(2, "0")}:00`;

const schema = z.object({
  origin: z.string().min(1, "Required"),
  destination: z.string().min(1, "Required"),
  date: z.string().min(1, "Pick a date"),
  time: z.string().min(1, "Pick a time"),
});
type FormData = z.infer<typeof schema>;

export const Route = createFileRoute("/_app/search")({
  component: SearchPage,
});

function SearchPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { date: defaultDate, time: defaultTime, origin: "", destination: "" },
  });

  const origin = watch("origin");
  const destination = watch("destination");
  const canSearch = !!origin && !!destination;

  const onSubmit = (d: FormData) => {
    navigate({
      to: "/results",
      search: { origin: d.origin, destination: d.destination, date: `${d.date}T${d.time}` },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
      <div>
        <Label htmlFor="origin">From</Label>
        <div className="relative mt-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="origin"
            placeholder="Enter pickup point"
            className="pl-9 h-11"
            {...register("origin")}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="destination">To</Label>
        <div className="relative mt-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="destination"
            placeholder="Enter destination"
            className="pl-9 h-11"
            {...register("destination")}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" className="mt-1 h-11" {...register("date")} />
        </div>
        <div>
          <Label htmlFor="time">Time</Label>
          <Input id="time" type="time" className="mt-1 h-11" {...register("time")} />
        </div>
      </div>

      <div>
        <Label className="mb-1 block">Showing your area</Label>
        <MapView height="180px" origin={origin} destination={destination} />
      </div>

      <Button type="submit" className="w-full h-11" disabled={!canSearch}>
        Search
      </Button>
    </form>
  );
}
