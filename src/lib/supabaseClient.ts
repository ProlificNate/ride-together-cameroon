// Stub — VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set in .env
// but the real client is NOT initialised in Turn 1.
// Replace this entire file with the real createClient() call in Turn 2.

export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    signOut: async () => ({ error: null }),
  },
} as const;
