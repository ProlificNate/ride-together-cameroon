import { Router, Request, Response } from "express";
import { MatchEngine } from "../services/MatchEngine";
import { supabaseAdmin } from "../lib/supabase";

export const tripsRouter = Router();

tripsRouter.get("/", async (req: Request, res: Response) => {
  try {
    const { origin, destination, date } = req.query;
    const trips = await MatchEngine.searchTrips({
      origin: origin as string,
      destination: destination as string,
      date: date as string,
    });
    // Format to match frontend Trip type expectations (e.g. camelCase)
    const formatted = trips.map((t) => ({
      ...t,
      seatsTotal: t.seats_total,
      seatsLeft: t.seats_left,
      pricePerSeat: t.price_per_seat,
      departureTime: t.departure_time,
      originCoords: { lat: 0, lng: 0 },
      destinationCoords: { lat: 0, lng: 0 },
    }));
    res.json(formatted);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

tripsRouter.get("/me", async (req: Request, res: Response) => {
  try {
    const driverId = res.locals.userId;
    const { data: trips, error } = await supabaseAdmin
      .from("trips")
      .select("*, driver:profiles!trips_driver_id_fkey(*)")
      .eq("driver_id", driverId)
      .order("departure_time", { ascending: true });

    if (error) throw error;
    
    const formatted = trips.map((t) => ({
      ...t,
      seatsTotal: t.seats_total,
      seatsLeft: t.seats_left,
      pricePerSeat: t.price_per_seat,
      departureTime: t.departure_time,
      originCoords: { lat: 0, lng: 0 },
      destinationCoords: { lat: 0, lng: 0 },
    }));
    res.json(formatted);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

tripsRouter.get("/:id", async (req: Request, res: Response) => {
  try {
    const { data: trip, error } = await supabaseAdmin
      .from("trips")
      .select("*, driver:profiles!trips_driver_id_fkey(*)")
      .eq("id", req.params.id)
      .single();

    if (error) throw error;
    if (!trip) return res.status(404).json({ error: "Not found" });

    res.json({
      ...trip,
      seatsTotal: trip.seats_total,
      seatsLeft: trip.seats_left,
      pricePerSeat: trip.price_per_seat,
      departureTime: trip.departure_time,
      originCoords: { lat: 0, lng: 0 },
      destinationCoords: { lat: 0, lng: 0 },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

tripsRouter.post("/", async (req: Request, res: Response) => {
  try {
    const driverId = res.locals.userId;
    const { origin, destination, departureTime, seats, pricePerSeat } = req.body;

    const { data: trip, error } = await supabaseAdmin
      .from("trips")
      .insert({
        driver_id: driverId,
        origin,
        destination,
        departure_time: departureTime,
        seats_total: seats,
        seats_left: seats,
        price_per_seat: pricePerSeat,
        status: "pending",
      })
      .select("*, driver:profiles!trips_driver_id_fkey(*)")
      .single();

    if (error) throw error;

    res.json({
      ...trip,
      seatsTotal: trip.seats_total,
      seatsLeft: trip.seats_left,
      pricePerSeat: trip.price_per_seat,
      departureTime: trip.departure_time,
      originCoords: { lat: 0, lng: 0 },
      destinationCoords: { lat: 0, lng: 0 },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
