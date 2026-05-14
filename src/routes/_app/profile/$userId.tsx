import { createFileRoute } from "@tanstack/react-router";
import { useUser, useAuth } from "@clerk/clerk-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "@/components/ui/StarRating";
import { BadgeCheck, Edit2 } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabaseWithToken } from "@/lib/supabaseClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/types";

export const Route = createFileRoute("/_app/profile/$userId")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { userId } = Route.useParams();
  
  const targetUserId = userId === "me" ? user?.id : userId;
  const isOwnProfile = user?.id === targetUserId;

  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");

  const [isEditingCar, setIsEditingCar] = useState(false);
  const [carInput, setCarInput] = useState("");

  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["profile", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return null;
      const token = await getToken({ template: "supabase" });
      const client = token ? supabaseWithToken(token) : (await import("@/lib/supabaseClient")).supabase;
      
      const { data, error } = await client
        .from("profiles")
        .select("*")
        .eq("id", targetUserId)
        .single();
        
      if (error) throw error;
      return data;
    },
    enabled: !!targetUserId,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (updates: { phone?: string | null; car_plate?: string | null }) => {
      const token = await getToken({ template: "supabase" });
      if (!token || !user?.id) throw new Error("Unauthorized");

      const { error } = await supabaseWithToken(token)
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
      toast.success("Profile updated");
    },
    onError: () => {
      toast.error("Failed to update profile");
    },
  });

  if (!isLoaded || isProfileLoading) {
    return (
      <div className="pt-2 animate-pulse space-y-4">
        <div className="h-20 w-20 rounded-full bg-muted mx-auto" />
        <div className="h-4 w-32 bg-muted rounded mx-auto" />
      </div>
    );
  }

  if (!user || !profile) return null;

  const initials = (profile.name ?? "U")
    .split(" ").map((p: string) => p[0]).slice(0, 2).join("").toUpperCase();

  const handlePhoneSave = () => {
    updateProfileMutation.mutate({ phone: phoneInput || null });
    setIsEditingPhone(false);
  };

  const handleCarSave = () => {
    updateProfileMutation.mutate({ car_plate: carInput || null });
    setIsEditingCar(false);
  };

  const role = profile.role as UserRole;
  const showCarPlate = role === "driver" || role === "both";

  return (
    <div className="pt-4 space-y-6 pb-20">
      <div className="flex flex-col items-center gap-3">
        <Avatar className="h-20 w-20">
          <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.name ?? ""} />
          <AvatarFallback className="bg-brand-light text-brand-dark text-xl font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="text-xl font-bold">{profile.name}</h1>
            {profile.verified && (
              <BadgeCheck className="h-5 w-5 text-primary" />
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5 capitalize">
            {role}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Member since {new Date(profile.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>

        <StarRating value={profile.avg_rating || 0} />
      </div>

      <div className="border border-border rounded-xl p-4 space-y-4 bg-card shadow-sm">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Account Details</h2>
        
        {isOwnProfile && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium">{user.primaryEmailAddress?.emailAddress}</span>
          </div>
        )}

        {/* Phone */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Phone Number</span>
            {!isEditingPhone && isOwnProfile ? (
              <div className="flex items-center gap-2">
                <span className="font-medium">{profile.phone || "Not set"}</span>
                <button 
                  onClick={() => {
                    setPhoneInput(profile.phone || "");
                    setIsEditingPhone(true);
                  }}
                  className="text-primary hover:text-primary/80 transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              </div>
            ) : !isEditingPhone ? (
              <span className="font-medium">{profile.phone || "Not provided"}</span>
            ) : null}
          </div>
          {isEditingPhone && (
            <div className="flex gap-2">
              <Input
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. +237 6XX XX XX XX"
                className="h-9"
              />
              <Button size="sm" onClick={handlePhoneSave} disabled={updateProfileMutation.isPending}>Save</Button>
              <Button size="sm" variant="outline" onClick={() => setIsEditingPhone(false)}>Cancel</Button>
            </div>
          )}
        </div>

        {/* Car Number Plate (only for drivers) */}
        {showCarPlate && (
          <div className="flex flex-col gap-2 pt-2 border-t">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Car Number Plate</span>
              {!isEditingCar && isOwnProfile ? (
                <div className="flex items-center gap-2">
                  <span className="font-medium">{profile.car_plate || "Not set"}</span>
                  <button 
                    onClick={() => {
                      setCarInput(profile.car_plate || "");
                      setIsEditingCar(true);
                    }}
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </div>
              ) : !isEditingCar ? (
                <span className="font-medium">{profile.car_plate || "Not provided"}</span>
              ) : null}
            </div>
            {isEditingCar && (
              <div className="flex gap-2">
                <Input
                  value={carInput}
                  onChange={(e) => setCarInput(e.target.value)}
                  placeholder="e.g. CE 123 AB"
                  className="h-9"
                />
                <Button size="sm" onClick={handleCarSave} disabled={updateProfileMutation.isPending}>Save</Button>
                <Button size="sm" variant="outline" onClick={() => setIsEditingCar(false)}>Cancel</Button>
              </div>
            )}
            <p className="text-[10px] text-muted-foreground mt-1">
              Adding your number plate helps riders identify your car for safety.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
