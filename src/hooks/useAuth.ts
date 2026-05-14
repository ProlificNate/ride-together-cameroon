import { useUser, useAuth as useClerkAuth } from "@clerk/clerk-react";
import { authStore } from "../store/authStore";
import type { User, UserRole } from "../types";

export function useAuth() {
  const { user, isLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useClerkAuth();
  const role = authStore((s) => s.role);
  const setRole = authStore((s) => s.setRole);

  const appUser: User | null =
    isLoaded && isSignedIn && user
      ? {
          id: user.id,
          name: user.fullName ?? user.username ?? "Waka User",
          phone: user.primaryPhoneNumber?.phoneNumber ?? null,
          carPlate: (user.publicMetadata?.carPlate as string) ?? null,
          avatarUrl: user.imageUrl ?? null,
          avgRating: (user.publicMetadata?.avgRating as number) ?? 0,
          reviewCount: (user.publicMetadata?.reviewCount as number) ?? 0,
          role: role ?? ((user.publicMetadata?.role as UserRole) ?? "rider"),
          verified: user.primaryEmailAddress?.verification.status === "verified",
          memberSince: user.createdAt?.toISOString() ?? new Date().toISOString(),
        }
      : null;

  return { user: appUser, isLoaded, isSignedIn, getToken, signOut, setRole };
}
