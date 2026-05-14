import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

// Anonymous client — for public reads and realtime subscriptions
export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Returns a Supabase client authenticated with a Clerk JWT.
 * The token must come from `getToken({ template: "supabase" })` in Clerk.
 * This lets Supabase RLS policies verify the caller via auth.jwt() ->> 'sub'.
 */
export function supabaseWithToken(token: string) {
  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { persistSession: false },
  });
}
