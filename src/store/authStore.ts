import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserRole } from "../types";

interface AuthState {
  role: UserRole | null;
  setRole: (role: UserRole) => void;
  clearRole: () => void;
}

export const authStore = create<AuthState>()(
  persist(
    (set) => ({
      role: null,
      setRole: (role) => set({ role }),
      clearRole: () => set({ role: null }),
    }),
    { name: "waka-auth" },
  ),
);
