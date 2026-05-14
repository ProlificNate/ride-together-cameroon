import { supabaseAdmin } from "../lib/supabase";

export class BookingService {
  static async requestSeat(tripId: string, riderId: string) {
    // 1. Check if trip exists and has seats
    const { data: trip, error: tripError } = await supabaseAdmin
      .from("trips")
      .select("seats_left, status")
      .eq("id", tripId)
      .single();

    if (tripError || !trip) throw new Error("Trip not found");
    if (trip.seats_left <= 0) throw new Error("No seats available");
    if (trip.status !== "pending" && trip.status !== "confirmed") throw new Error("Trip is not available");

    // 2. Create pending booking
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .insert({
        trip_id: tripId,
        rider_id: riderId,
        status: "pending",
      })
      .select("*, trip:trips(*), rider:profiles!bookings_rider_id_fkey(*)")
      .single();

    if (bookingError) throw bookingError;
    return booking;
  }

  static async respondToRequest(bookingId: string, driverId: string, action: "accept" | "decline") {
    // 1. Get booking and verify driver owns the trip
    const { data: booking, error: fetchError } = await supabaseAdmin
      .from("bookings")
      .select("*, trip:trips(*)")
      .eq("id", bookingId)
      .single();

    if (fetchError || !booking) throw new Error("Booking not found");
    if (booking.trip.driver_id !== driverId) throw new Error("Unauthorized");
    if (booking.status !== "pending") throw new Error("Booking already processed");

    const newStatus = action === "accept" ? "confirmed" : "declined";

    // 2. Update booking status
    const { data: updatedBooking, error: updateError } = await supabaseAdmin
      .from("bookings")
      .update({ status: newStatus })
      .eq("id", bookingId)
      .select("*, trip:trips(*), rider:profiles!bookings_rider_id_fkey(*)")
      .single();

    if (updateError) throw updateError;

    // 3. If accepted, decrement seats on trip
    if (action === "accept") {
      await supabaseAdmin.rpc("decrement_seats", { trip_id: booking.trip_id });
    }

    return updatedBooking;
  }
}
