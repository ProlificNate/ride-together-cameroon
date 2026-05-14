export type UserRole = "rider" | "driver" | "both";

export interface User {
  id: string;
  name: string;
  phone: string | null;
  carPlate: string | null;
  avatarUrl: string | null;
  avgRating: number;
  reviewCount: number;
  role: UserRole;
  verified: boolean;
  memberSince: string;
}

export interface Trip {
  id: string;
  driverId: string;
  driver: User;
  origin: string;
  originCoords: { lat: number; lng: number };
  destination: string;
  destinationCoords: { lat: number; lng: number };
  departureTime: string;
  seatsTotal: number;
  seatsLeft: number;
  pricePerSeat: number;
  status: "pending" | "confirmed" | "active" | "completed" | "cancelled";
  proximityScore?: number;
}

export interface Booking {
  id: string;
  tripId: string;
  trip: Trip;
  riderId: string;
  rider: User;
  status: "pending" | "confirmed" | "declined" | "cancelled";
  createdAt: string;
}

export interface Review {
  id: string;
  tripId: string;
  reviewerId: string;
  revieweeId: string;
  reviewee: User;
  rating: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  comment: string | null;
  createdAt: string;
}

export interface SearchParams {
  origin: string;
  destination: string;
  date: string;
}
