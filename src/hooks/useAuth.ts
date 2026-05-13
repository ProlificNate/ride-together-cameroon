import { authStore } from "@/store/authStore";

export function useAuth() {
  const user = authStore((s) => s.user);
  const token = authStore((s) => s.token);
  const setSession = authStore((s) => s.setSession);
  const clearSession = authStore((s) => s.clearSession);
  return {
    user,
    token,
    isAuthenticated: !!token,
    setSession,
    clearSession,
  };
}
