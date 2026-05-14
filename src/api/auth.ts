import type { User } from "@/types";

const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));

export async function loginWithPhone(
  phone: string,
  _password: string,
): Promise<{ user: User; token: string }> {
  await delay();
  return {
    token: "mock-jwt-token",
    user: {
      id: "me",
      name: "Test User",
      phone,
      carPlate: null,
      avatarUrl: null,
      avgRating: 0,
      reviewCount: 0,
      role: "both",
      verified: true,
      memberSince: new Date().toISOString(),
    },
  };
}

export async function registerUser(data: {
  name: string;
  phone: string;
  password: string;
}): Promise<{ user: User; token: string }> {
  await delay();
  return loginWithPhone(data.phone, data.password);
}

export async function verifyOtp(_phone: string, _otp: string): Promise<boolean> {
  await delay();
  return true;
}
