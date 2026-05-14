import { useRouter, useLocation } from "@tanstack/react-router";
import { ArrowLeft, LogOut } from "lucide-react";
import { useClerk } from "@clerk/clerk-react";

const TITLES: Record<string, string> = {
  "/search": "Find a ride",
  "/results": "Available rides",
  "/driver/post": "Post a trip",
  "/driver/requests": "Ride requests",
  "/driver/active": "Active trip",
  "/driver/trips": "My trips",
  "/bookings": "My bookings",
  "/notifications": "Notifications",
};

function titleFor(path: string): string {
  if (TITLES[path]) return TITLES[path];
  if (path.startsWith("/rides/")) return "Ride details";
  if (path.startsWith("/profile/")) return "Profile";
  return "";
}

export function TopBar() {
  const router = useRouter();
  const location = useLocation();
  const { signOut } = useClerk();
  const path = location.pathname;
  const isHome = path === "/";

  const handleSignOut = async () => {
    await signOut();
    router.navigate({ to: "/login" });
  };

  return (
    <header className="sticky top-0 z-20 h-14 bg-background border-b border-border/40 flex items-center px-4">
      {isHome ? (
        <>
          <div className="flex-1 text-center">
            <span className="font-bold text-lg tracking-tight">
              <span className="text-primary">Waka</span>
              <span className="text-foreground">2Gether</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="h-11 w-11 -mr-2 inline-flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => router.history.back()}
            className="h-11 w-11 -ml-2 inline-flex items-center justify-center text-foreground"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1 text-center pr-9">
            <h1 className="text-base font-semibold truncate">
              {titleFor(path)}
            </h1>
          </div>
        </>
      )}
    </header>
  );
}
