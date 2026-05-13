import type { Trip, Booking, SearchParams, User } from "@/types";

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

const MOCK_DRIVER: User = {
  id: "u1",
  name: "Emmanuel K.",
  phone: "+237670001234",
  avatarUrl: null,
  avgRating: 4.7,
  reviewCount: 34,
  role: "driver",
  verified: true,
  memberSince: "2024-01-10T00:00:00Z",
};

const MOCK_RIDER: User = {
  id: "r1",
  name: "Amara N.",
  phone: "+237680005678",
  avatarUrl: null,
  avgRating: 4.2,
  reviewCount: 8,
  role: "rider",
  verified: true,
  memberSince: "2024-06-01T00:00:00Z",
};

export const MOCK_TRIPS: Trip[] = [
  {
    id: "t1",
    driverId: "u1",
    driver: MOCK_DRIVER,
    origin: "Molyko, Buea",
    originCoords: { lat: 4.154, lng: 9.243 },
    destination: "Bonduma, Buea",
    destinationCoords: { lat: 4.162, lng: 9.231 },
    departureTime: new Date(Date.now() + 3_600_000).toISOString(),
    seatsTotal: 4,
    seatsLeft: 2,
    pricePerSeat: 500,
    status: "confirmed",
    proximityScore: 0.95,
  },
  {
    id: "t2",
    driverId: "u1",
    driver: MOCK_DRIVER,
    origin: "Soppo, Buea",
    originCoords: { lat: 4.148, lng: 9.251 },
    destination: "Mile 17, Buea",
    destinationCoords: { lat: 4.171, lng: 9.259 },
    departureTime: new Date(Date.now() + 7_200_000).toISOString(),
    seatsTotal: 3,
    seatsLeft: 1,
    pricePerSeat: 300,
    status: "confirmed",
    proximityScore: 0.82,
  },
  {
    id: "t3",
    driverId: "u1",
    driver: MOCK_DRIVER,
    origin: "Great Soppo, Buea",
    originCoords: { lat: 4.145, lng: 9.248 },
    destination: "Clerks Quarter, Buea",
    destinationCoords: { lat: 4.158, lng: 9.238 },
    departureTime: new Date(Date.now() + 10_800_000).toISOString(),
    seatsTotal: 2,
    seatsLeft: 2,
    pricePerSeat: 400,
    status: "confirmed",
    proximityScore: 0.74,
  },
];

export async function searchTrips(_params: SearchParams): Promise<Trip[]> {
  await delay();
  return MOCK_TRIPS;
}

export async function getTripById(id: string): Promise<Trip> {
  await delay();
  const trip = MOCK_TRIPS.find((t) => t.id === id);
  if (!trip) throw new Error("Trip not found");
  return trip;
}

export async function postTrip(data: {
  origin: string;
  destination: string;
  originCoords: { lat: number; lng: number };
  destinationCoords: { lat: number; lng: number };
  departureTime: string;
  seats: number;
  pricePerSeat: number;
}): Promise<Trip> {
  await delay(600);
  return {
    ...MOCK_TRIPS[0],
    id: `t_${Date.now()}`,
    origin: data.origin,
    destination: data.destination,
    originCoords: data.originCoords,
    destinationCoords: data.destinationCoords,
    departureTime: data.departureTime,
    seatsTotal: data.seats,
    seatsLeft: data.seats,
    pricePerSeat: data.pricePerSeat,
  };
}

export async function requestBooking(tripId: string): Promise<Booking> {
  await delay();
  const trip = MOCK_TRIPS.find((t) => t.id === tripId) ?? MOCK_TRIPS[0];
  return {
    id: `b_${Date.now()}`,
    tripId,
    trip,
    riderId: "me",
    rider: MOCK_RIDER,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
}

export async function getPendingRequests(): Promise<Booking[]> {
  await delay();
  return [
    {
      id: "b1",
      tripId: "t1",
      trip: MOCK_TRIPS[0],
      riderId: "r1",
      rider: MOCK_RIDER,
      status: "pending",
      createdAt: new Date(Date.now() - 600_000).toISOString(),
    },
    {
      id: "b2",
      tripId: "t1",
      trip: MOCK_TRIPS[0],
      riderId: "r2",
      rider: {
        ...MOCK_RIDER,
        id: "r2",
        name: "Blessing T.",
        avgRating: 4.8,
        reviewCount: 15,
      },
      status: "pending",
      createdAt: new Date(Date.now() - 1_200_000).toISOString(),
    },
  ];
}

export async function respondToBooking(
  bookingId: string,
  action: "accept" | "decline",
): Promise<Booking> {
  await delay();
  return {
    id: bookingId,
    tripId: "t1",
    trip: MOCK_TRIPS[0],
    riderId: "r1",
    rider: MOCK_RIDER,
    status: action === "accept" ? "confirmed" : "declined",
    createdAt: new Date().toISOString(),
  };
}

import { queryOptions } from "@tanstack/react-query";

export const tripKeys = {
  all: ["trips"] as const,
  search: (params: SearchParams) => [...tripKeys.all, "search", params] as const,
  detail: (id: string) => [...tripKeys.all, "detail", id] as const,
  pendingRequests: () => [...tripKeys.all, "pending-requests"] as const,
};

export const searchTripsOptions = (params: SearchParams) =>
  queryOptions({
    queryKey: tripKeys.search(params),
    queryFn: () => searchTrips(params),
  });

export const tripDetailOptions = (id: string) =>
  queryOptions({
    queryKey: tripKeys.detail(id),
    queryFn: () => getTripById(id),
  });

export const pendingRequestsOptions = () =>
  queryOptions({
    queryKey: tripKeys.pendingRequests(),
    queryFn: () => getPendingRequests(),
  });
