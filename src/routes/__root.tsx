import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  Outlet,
  createRootRouteWithContext,
  Link,
  useRouter,
} from "@tanstack/react-router";
import { ClerkProvider, useAuth } from "@clerk/clerk-react";
import { Toaster } from "@/components/ui/sonner";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { authStore } from "@/store/authStore";

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-6xl font-bold text-foreground">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page doesn&apos;t exist.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient; auth: { userId: string | null } }>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function SyncProfile() {
  const { getToken, userId } = useAuth();
  const setRole = authStore((s) => s.setRole);

  useEffect(() => {
    if (!userId) return;
    
    let isActive = true;
    async function fetchRole() {
      try {
        const token = await getToken({ template: "supabase" });
        if (!token) return;
        
        const db = supabaseWithToken(token);
        const { data } = await db.from("profiles").select("role").eq("id", userId).single();
        
        if (isActive && data?.role) {
          setRole(data.role);
        }
      } catch (err) {
        console.error("Failed to sync profile role", err);
      }
    }
    
    fetchRole();
    return () => { isActive = false; };
  }, [userId, getToken, setRole]);

  return null;
}

function AppContent() {
  const { queryClient } = Route.useRouteContext();
  const { userId } = useAuth();
  const router = useRouter();

  if (router.options.context) {
    router.options.context.auth = { userId: userId ?? null };
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SyncProfile />
      <Outlet />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}

function RootComponent() {
  const router = useRouter();
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      routerPush={(to: string) => router.navigate({ to })}
      routerReplace={(to: string) => router.navigate({ to, replace: true })}
    >
      <AppContent />
    </ClerkProvider>
  );
}
