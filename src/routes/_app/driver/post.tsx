import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapView } from "@/components/map/MapView";
import { MapPin, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { authStore } from "@/store/authStore";

const schema = z.object({
  origin: z.string().min(3, "Enter a valid origin"),
  destination: z.string().min(3, "Enter a valid destination"),
  date: z.string().min(1, "Pick a date"),
  time: z.string().min(1, "Pick a time"),
  seats: z.number().int().min(1).max(6),
  pricePerSeat: z.number().int().min(100, "Minimum XAF 100"),
});
type FormData = z.infer<typeof schema>;

export const Route = createFileRoute("/_app/driver/post")({
  beforeLoad: () => {
    if (authStore.getState().role === "rider") {
      throw redirect({ to: "/" });
    }
  },
  component: PostTripPage,
});

function PostTripPage() {
  const navigate = useNavigate();
  const { getToken, userId } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      origin: "",
      destination: "",
      date: today,
      time: "08:00",
      seats: 2,
      pricePerSeat: 500,
    },
  });

  const origin = watch("origin");
  const destination = watch("destination");

  const mutation = useMutation({
    mutationFn: async (d: FormData) => {
      const token = await getToken({ template: "supabase" });
      if (!token || !userId) throw new Error("Not authenticated");
      
      const { data, error } = await supabaseWithToken(token)
        .from("trips")
        .insert({
          driver_id: userId,
          origin: d.origin,
          destination: d.destination,
          departure_time: `${d.date}T${d.time}:00`,
          seats_total: d.seats,
          seats_left: d.seats,
          price_per_seat: d.pricePerSeat,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Trip posted");
      navigate({ to: "/driver/trips" });
    },
    onError: (err: any) => {
      console.error(err);
      toast.error(err.message || "Could not post trip.");
    },
  });

  return (
    <form
      onSubmit={handleSubmit((d) => mutation.mutate(d))}
      className="space-y-4 pt-2 pb-6"
    >
      <div>
        <Label htmlFor="origin">Origin</Label>
        <div className="relative mt-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="origin"
            className="pl-9 h-11"
            placeholder="Pickup point"
            {...register("origin")}
          />
        </div>
        {errors.origin && (
          <p className="text-xs text-red-600 mt-1">{errors.origin.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="destination">Destination</Label>
        <div className="relative mt-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="destination"
            className="pl-9 h-11"
            placeholder="Drop-off"
            {...register("destination")}
          />
        </div>
        {errors.destination && (
          <p className="text-xs text-red-600 mt-1">
            {errors.destination.message}
          </p>
        )}
      </div>

      <div>
        <Label className="mb-1 block text-sm">Route preview</Label>
        <MapView height="160px" origin={origin} destination={destination} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" className="mt-1 h-11" {...register("date")} />
          {errors.date && (
            <p className="text-xs text-red-600 mt-1">{errors.date.message}</p>
          )}
        </div>
        <div>
          <Label htmlFor="time">Time</Label>
          <Input id="time" type="time" className="mt-1 h-11" {...register("time")} />
          {errors.time && (
            <p className="text-xs text-red-600 mt-1">{errors.time.message}</p>
          )}
        </div>
      </div>

      <div>
        <Label className="text-sm">Seats available</Label>
        <Controller
          control={control}
          name="seats"
          render={({ field }) => (
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                className="h-11 w-11 rounded-md border border-input flex items-center justify-center disabled:opacity-50"
                onClick={() => field.onChange(Math.max(1, field.value - 1))}
                disabled={field.value <= 1}
                aria-label="Decrease seats"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-lg font-semibold">
                {field.value}
              </span>
              <button
                type="button"
                className="h-11 w-11 rounded-md border border-input flex items-center justify-center disabled:opacity-50"
                onClick={() => field.onChange(Math.min(6, field.value + 1))}
                disabled={field.value >= 6}
                aria-label="Increase seats"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          )}
        />
        {errors.seats && (
          <p className="text-xs text-red-600 mt-1">{errors.seats.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="pricePerSeat">Price per seat</Label>
        <div className="mt-1 flex">
          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
            XAF
          </span>
          <Input
            id="pricePerSeat"
            type="number"
            inputMode="numeric"
            className="rounded-l-none h-11"
            {...register("pricePerSeat", { valueAsNumber: true })}
          />
        </div>
        {errors.pricePerSeat && (
          <p className="text-xs text-red-600 mt-1">
            {errors.pricePerSeat.message}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full h-11" disabled={mutation.isPending}>
        {mutation.isPending ? "Posting..." : "Post trip"}
      </Button>
    </form>
  );
}
