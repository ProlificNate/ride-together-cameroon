import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { authStore } from "@/store/authStore";
import { AppShell } from "@/components/layout/AppShell";

export const Route = createFileRoute("/_app")({
  beforeLoad: () => {
    if (typeof window !== "undefined" && !authStore.getState().token) {
      throw redirect({ to: "/login" });
    }
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
