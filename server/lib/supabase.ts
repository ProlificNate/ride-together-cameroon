import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

// We use the service role key to bypass RLS for server-side operations if needed,
// but for Waka2Gether Turn 2 we can just use the regular key if service key is missing.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
