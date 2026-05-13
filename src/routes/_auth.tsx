import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
  component: () => (
    <div className="min-h-screen bg-background flex flex-col">
      <Outlet />
    </div>
  ),
});
