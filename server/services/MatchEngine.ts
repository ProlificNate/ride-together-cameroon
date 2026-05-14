import { supabaseAdmin } from "../lib/supabase";

export class MatchEngine {
  static async searchTrips(params: { origin?: string; destination?: string; date?: string }) {
    let query = supabaseAdmin
      .from("trips")
      .select(`
        *,
        driver:profiles!trips_driver_id_fkey(*)
      `)
      .eq("status", "pending") // or "confirmed" depending on state
      .gt("seats_left", 0)
      .order("departure_time", { ascending: true });

    if (params.origin) {
      // In a real app, use PostGIS or text search. For this minimal version:
      query = query.ilike("origin", `%${params.origin}%`);
    }
    if (params.destination) {
      query = query.ilike("destination", `%${params.destination}%`);
    }
    if (params.date) {
      query = query.gte("departure_time", `${params.date}T00:00:00Z`);
      query = query.lte("departure_time", `${params.date}T23:59:59Z`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }
}
