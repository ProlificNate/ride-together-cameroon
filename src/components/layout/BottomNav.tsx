import { Link, useLocation } from "@tanstack/react-router";
import { Home, Search, Car, User, Plus } from "lucide-react";
import { authStore } from "@/store/authStore";
import { notificationStore } from "@/store/notificationStore";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/" as const, icon: Home, label: "Home" },
  { to: "/search" as const, icon: Search, label: "Search" },
  { to: "/driver/trips" as const, icon: Car, label: "Trips" },
  { to: "/profile/$userId" as const, params: { userId: "me" }, icon: User, label: "Profile" },
];

export function BottomNav() {
  const location = useLocation();
  const path = location.pathname;
  const role = authStore((s) => s.role);
  const unread = notificationStore((s) => s.unreadCount);
  const showFab = role === "driver" || role === "both";

  return (
    <>
      {showFab && (
        <Link
          to="/driver/post"
          aria-label="Post a trip"
          className="fixed bottom-14 left-1/2 -translate-x-1/2 z-30 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center"
        >
          <Plus className="h-6 w-6" />
        </Link>
      )}
      <nav className="fixed bottom-0 inset-x-0 z-20 h-16 bg-background border-t border-border/40 grid grid-cols-4">
        {TABS.map((tab) => {
          const to = tab.to as string;
          const active =
            to === "/"
              ? path === "/"
              : path === to || path.startsWith(to + "/");
          const Icon = tab.icon;
          const isProfile = tab.to === "/profile/$userId";
          return (
            <Link
              key={tab.label}
              to={tab.to as any}
              params={tab.params as any}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-h-[44px]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {isProfile && unread > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </span>
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
