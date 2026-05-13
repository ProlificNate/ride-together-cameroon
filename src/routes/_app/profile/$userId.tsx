import { createFileRoute } from "@tanstack/react-router";

function ComingSoon() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <p className="text-muted-foreground text-sm">Coming soon</p>
    </div>
  );
}

export const Route = createFileRoute("/_app/profile/$userId")({
  component: ComingSoon,
});
