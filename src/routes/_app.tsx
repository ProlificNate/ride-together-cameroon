import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { supabase } from "@/lib/supabaseClient";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context }) => {
    // context.auth is populated by __root.tsx
    const { userId } = context.auth ?? {};
    if (!userId) throw redirect({ to: "/login" });

    // Check if user has completed onboarding
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .single();

    if (!profile) throw redirect({ to: "/onboarding" });
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
