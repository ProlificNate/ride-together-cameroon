import type { AxiosInstance } from "axios";
import type { Booking } from "../types";

export const createBookingApi = (client: AxiosInstance) => ({
  request: async (tripId: string) =>
    (await client.post<Booking>("/bookings/request", { tripId })).data,
  getPending: async () =>
    (await client.get<Booking[]>("/bookings/pending")).data,
  respond: async (bookingId: string, action: "accept" | "decline") =>
    (await client.post<Booking>(`/bookings/${bookingId}/respond`, { action })).data,
  myBookings: async () =>
    (await client.get<Booking[]>("/bookings/me")).data,
});
