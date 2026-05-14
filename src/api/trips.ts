import type { AxiosInstance } from "axios";
import type { Trip, SearchParams, Review } from "../types";

export const createTripApi = (client: AxiosInstance) => ({
  search: async (params: SearchParams) =>
    (await client.get<Trip[]>("/trips", { params })).data,
  getById: async (id: string) =>
    (await client.get<Trip>(`/trips/${id}`)).data,
  post: async (data: Record<string, unknown>) =>
    (await client.post<Trip>("/trips", data)).data,
  myTrips: async () =>
    (await client.get<Trip[]>("/trips/me")).data,
});

// -------------------------------------------------------------------
// Mock reviews (used until the Express API is ready)
// -------------------------------------------------------------------
const delay = (ms = 400) => new Promise<void>((r) => setTimeout(r, ms));

const MOCK_REVIEWS: Review[] = [
  {
    id: "rev-1",
    tripId: "trip-1",
    reviewerId: "user_dummy_rider_1",
    revieweeId: "user_dummy_driver_1",
    reviewee: {
      id: "user_dummy_driver_1",
      name: "Emmanuel Tabi",
      phone: null,
      carPlate: "LT 4521 A",
      avatarUrl: null,
      avgRating: 4.8,
      reviewCount: 23,
      role: "driver",
      verified: true,
      memberSince: "2023-01-01T00:00:00Z",
    },
    rating: 5,
    tags: ["Punctual", "Safe driver", "Friendly"],
    comment: "Emmanuel was very professional. The car was clean and he drove safely. Will definitely book again!",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: "rev-2",
    tripId: "trip-2",
    reviewerId: "user_dummy_rider_2",
    revieweeId: "user_dummy_driver_1",
    reviewee: {
      id: "user_dummy_driver_1",
      name: "Emmanuel Tabi",
      phone: null,
      carPlate: "LT 4521 A",
      avatarUrl: null,
      avgRating: 4.8,
      reviewCount: 23,
      role: "driver",
      verified: true,
      memberSince: "2023-01-01T00:00:00Z",
    },
    rating: 4,
    tags: ["Punctual", "Good music"],
    comment: "Good ride overall. A little late at pickup but made up time on the road.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: "rev-3",
    tripId: "trip-3",
    reviewerId: "user_dummy_rider_1",
    revieweeId: "user_dummy_driver_1",
    reviewee: {
      id: "user_dummy_driver_1",
      name: "Emmanuel Tabi",
      phone: null,
      carPlate: "LT 4521 A",
      avatarUrl: null,
      avgRating: 4.8,
      reviewCount: 23,
      role: "driver",
      verified: true,
      memberSince: "2023-01-01T00:00:00Z",
    },
    rating: 3,
    tags: ["Safe driver"],
    comment: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
  },
];

export async function getReviewsByDriverId(_driverId: string): Promise<Review[]> {
  await delay();
  return MOCK_REVIEWS;
}

// Query key factory
export const reviewKeys = {
  byDriver: (driverId: string) => ["reviews", driverId] as const,
};
