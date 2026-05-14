import { Router, Request, Response } from "express";
import { BookingService } from "../services/BookingService";
import { supabaseAdmin } from "../lib/supabase";

export const bookingsRouter = Router();

bookingsRouter.post("/request", async (req: Request, res: Response) => {
  try {
    const riderId = res.locals.userId;
    const { tripId } = req.body;
    const booking = await BookingService.requestSeat(tripId, riderId);
    
    // Format to frontend
    res.json({
      ...booking,
      tripId: booking.trip_id,
      riderId: booking.rider_id,
      createdAt: booking.created_at,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

bookingsRouter.get("/pending", async (req: Request, res: Response) => {
  try {
    const driverId = res.locals.userId;
    // Get pending bookings for trips owned by this driver
    const { data: bookings, error } = await supabaseAdmin
      .from("bookings")
      .select("*, trip:trips!inner(*), rider:profiles!bookings_rider_id_fkey(*)")
      .eq("status", "pending")
      .eq("trips.driver_id", driverId);

    if (error) throw error;

    res.json(
      bookings.map((b) => ({
        ...b,
        tripId: b.trip_id,
        riderId: b.rider_id,
        createdAt: b.created_at,
      }))
    );
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

bookingsRouter.get("/me", async (req: Request, res: Response) => {
  try {
    const riderId = res.locals.userId;
    const { data: bookings, error } = await supabaseAdmin
      .from("bookings")
      .select("*, trip:trips(*, driver:profiles!trips_driver_id_fkey(*)), rider:profiles!bookings_rider_id_fkey(*)")
      .eq("rider_id", riderId);

    if (error) throw error;

    res.json(
      bookings.map((b) => ({
        ...b,
        tripId: b.trip_id,
        riderId: b.rider_id,
        createdAt: b.created_at,
        trip: {
          ...b.trip,
          seatsTotal: b.trip.seats_total,
          seatsLeft: b.trip.seats_left,
          pricePerSeat: b.trip.price_per_seat,
          departureTime: b.trip.departure_time,
          originCoords: { lat: 0, lng: 0 },
          destinationCoords: { lat: 0, lng: 0 },
        }
      }))
    );
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

bookingsRouter.post("/:id/respond", async (req: Request, res: Response) => {
  try {
    const driverId = res.locals.userId;
    const { id } = req.params;
    const { action } = req.body; // 'accept' or 'decline'
    
    const booking = await BookingService.respondToRequest(id, driverId, action);
    
    res.json({
      ...booking,
      tripId: booking.trip_id,
      riderId: booking.rider_id,
      createdAt: booking.created_at,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
