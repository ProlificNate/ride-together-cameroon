import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { verifyOtp } from "@/api/auth";
import { authStore } from "@/store/authStore";
import { toast } from "sonner";

export const Route = createFileRoute("/_auth/verify-phone")({
  component: VerifyPhonePage,
});

function VerifyPhonePage() {
  const navigate = useNavigate();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [countdown, setCountdown] = useState(60);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const phone = authStore((s) => s.user?.phone) ?? "";

  const mutation = useMutation({
    mutationFn: (otp: string) => verifyOtp(phone, otp),
    onSuccess: () => {
      toast.success("Phone verified");
      navigate({ to: "/" });
    },
    onError: () => toast.error("Invalid code. Try again."),
  });

  // Countdown using setInterval — set up via ref callback (no useEffect for fetching)
  const startCountdown = () => {
    setCountdown(60);
    const interval = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  // Initialise on mount via callback ref on first input
  const firstInputRef = (el: HTMLInputElement | null) => {
    inputs.current[0] = el;
    if (el && countdown === 60 && !el.dataset.initialised) {
      el.dataset.initialised = "1";
      el.focus();
      startCountdown();
    }
  };

  const handleChange = (i: number, val: string) => {
    const v = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) inputs.current[i + 1]?.focus();
    if (next.every((d) => d) && next.join("").length === 6) {
      mutation.mutate(next.join(""));
    }
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-16 p-6 w-full">
      <div className="text-center mb-8">
        <h1 className="text-xl font-semibold">Verify your phone</h1>
        <p className="text-sm text-muted-foreground mt-1">
          We sent a 6-digit code to {phone || "your phone"}.
        </p>
      </div>

      <div className="flex justify-between gap-2 mb-6">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={i === 0 ? firstInputRef : (el) => {
              inputs.current[i] = el;
            }}
            inputMode="numeric"
            maxLength={1}
            value={d}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="w-11 h-12 text-center text-lg font-semibold border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
        ))}
      </div>

      <Button
        type="button"
        variant="ghost"
        disabled={countdown > 0}
        onClick={startCountdown}
        className="w-full h-11"
      >
        {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
      </Button>

      {mutation.isPending && (
        <p className="text-center text-sm text-muted-foreground mt-4">
          Verifying...
        </p>
      )}
    </div>
  );
}
