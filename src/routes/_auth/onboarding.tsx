import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useUser, useAuth } from "@clerk/clerk-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { authStore } from "@/store/authStore";
import type { UserRole } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Car, User, Users, Camera, Loader2 } from "lucide-react";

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

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isLoaded && user) {
      setName(user.fullName || "");
      // Prefill with Clerk profile picture if available
      if (user.imageUrl) {
        setAvatarPreview(user.imageUrl);
      }
    }
  }, [isLoaded, user]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const uploadAvatar = async (token: string): Promise<string | null> => {
    if (!avatarFile || !user) return null;
    setAvatarUploading(true);
    try {
      const db = supabaseWithToken(token);
      const ext = avatarFile.name.split(".").pop();
      const filePath = `${user.id}/avatar.${ext}`;

      const { error: uploadError } = await db.storage
        .from("avatars")
        .upload(filePath, avatarFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = db.storage.from("avatars").getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err) {
      console.error("Avatar upload error:", err);
      toast.error("Could not upload photo. Your profile will use the default.");
      return null;
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!user || !name || !role) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const token = await getToken({ template: "supabase" });
      if (!token) throw new Error("Could not obtain auth token.");

      // Upload avatar if user picked one
      let avatarUrl: string | null = user.imageUrl || null;
      if (avatarFile) {
        const uploaded = await uploadAvatar(token);
        if (uploaded) avatarUrl = uploaded;
      }

      const db = supabaseWithToken(token);
      const verified = user.primaryEmailAddress?.verification.status === "verified";

      const { error: dbError } = await db.from("profiles").insert({
        id: user.id,
        name,
        role,
        verified,
        avatar_url: avatarUrl,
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

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex flex-col min-h-[80vh] px-4 max-w-md mx-auto pt-10 pb-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-brand-dark">Complete Profile</h1>
        <p className="text-muted-foreground mt-2">
          Just a few more details before you hit the road.
        </p>
      </div>

      <div className="space-y-6 flex-1">

        {/* ── Avatar picker ───────────────────────────────────────── */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative group w-24 h-24 rounded-full overflow-hidden bg-muted border-2 border-dashed border-border hover:border-primary transition-colors"
            aria-label="Upload profile photo"
          >
            {avatarPreview ? (
              <img
                src={avatarPreview}
                alt="Profile preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="flex items-center justify-center w-full h-full text-2xl font-bold text-muted-foreground">
                {initials || <Camera className="h-8 w-8 text-muted-foreground" />}
              </span>
            )}
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="h-6 w-6 text-white" />
            </div>
          </button>
          <p className="text-xs text-muted-foreground">
            Tap to add a profile photo{" "}
            <span className="text-muted-foreground/60">(optional)</span>
          </p>
          <input
            ref={fileInputRef}
            id="avatar-upload"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>

        {/* ── Name ────────────────────────────────────────────────── */}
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

        {/* ── Role ────────────────────────────────────────────────── */}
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
        className="w-full h-12 mt-8 text-lg gap-2"
        onClick={handleSubmit}
        disabled={!name || !role || isSubmitting || avatarUploading}
      >
        {(isSubmitting || avatarUploading) && <Loader2 className="h-4 w-4 animate-spin" />}
        {isSubmitting ? "Saving..." : avatarUploading ? "Uploading photo..." : "Continue"}
      </Button>
    </div>
  );
}
