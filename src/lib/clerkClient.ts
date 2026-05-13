// Stub — VITE_CLERK_PUBLISHABLE_KEY is set in .env
// but ClerkProvider is NOT mounted in Turn 1.
// Replace with real Clerk initialisation in Turn 2.

export const clerkStub = {
  isLoaded: false,
  userId: null as string | null,
} as const;
