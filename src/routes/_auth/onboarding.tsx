import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useUser, useAuth } from "@clerk/clerk-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { authStore } from "@/store/authStore";
import type { UserRole } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Car, User, Users } from "lucide-react";

export const Route = createFileRoute("/_auth/onboarding")({
  component: OnboardingPage,
});

function OnboardingPage() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && user) {
      setName(user.fullName || "");
    }
  }, [isLoaded, user]);

  const handleSubmit = async () => {
    if (!user || !name || !role) return;
    setIsSubmitting(true);
    setError(null);

    try {
      // Get a Supabase-compatible token from Clerk
      // Requires a Clerk JWT Template named "supabase" signed with the Supabase JWT secret
      const token = await getToken({ template: "supabase" });
      if (!token) throw new Error("Could not obtain auth token.");

      const db = supabaseWithToken(token);
      const verified = user.primaryEmailAddress?.verification.status === "verified";

      const { error: dbError } = await db.from("profiles").insert({
        id: user.id,
        name,
        role,
        verified,
        avatar_url: user.imageUrl,
        phone: null,
      });

      if (dbError) throw dbError;

      authStore.getState().setRole(role);
      toast.success("Welcome to Waka2Gether!");
      navigate({ to: "/" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save profile. Please try again.";
      setError(msg);
      setIsSubmitting(false);
    }
  };

  const roles = [
    { id: "rider",  title: "Rider",  desc: "Find and book rides",                 icon: User  },
    { id: "driver", title: "Driver", desc: "Offer seats in your car",              icon: Car   },
    { id: "both",   title: "Both",   desc: "Ride and drive depending on the day",  icon: Users },
  ] as const;

  return (
    <div className="flex flex-col min-h-[80vh] px-4 max-w-md mx-auto pt-12 pb-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-dark">Complete Profile</h1>
        <p className="text-muted-foreground mt-2">
          Just a few more details before you hit the road.
        </p>
      </div>

      <div className="space-y-6 flex-1">
        <div>
          <Label htmlFor="name" className="text-base">What should we call you?</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 h-12 text-lg"
            placeholder="Your full name"
          />
        </div>

        <div>
          <Label className="text-base block mb-3">How will you use Waka2Gether?</Label>
          <div className="space-y-3">
            {roles.map((r) => {
              const Icon = r.icon;
              const isSelected = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={cn(
                    "w-full flex items-center p-4 border rounded-xl text-left transition-colors min-h-[60px]",
                    isSelected
                      ? "border-primary bg-brand-light"
                      : "border-border hover:bg-muted/50"
                  )}
                >
                  <div
                    className={cn(
                      "p-2 rounded-full mr-4 shrink-0",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm">{r.title}</h3>
                    <p className="text-xs text-muted-foreground">{r.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      <Button
        className="w-full h-12 mt-8 text-lg"
        onClick={handleSubmit}
        disabled={!name || !role || isSubmitting}
      >
        {isSubmitting ? "Saving..." : "Continue"}
      </Button>
    </div>
  );
}
