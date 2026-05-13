import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginWithPhone } from "@/api/auth";
import { authStore } from "@/store/authStore";
import { toast } from "sonner";

const schema = z.object({
  phone: z.string().min(9, "Enter at least 9 digits"),
  password: z.string().min(6, "Min 6 characters"),
});
type FormData = z.infer<typeof schema>;

export const Route = createFileRoute("/_auth/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (d: FormData) => loginWithPhone(`+237${d.phone}`, d.password),
    onSuccess: (res) => {
      authStore.getState().setSession(res.user, res.token);
      navigate({ to: "/" });
    },
    onError: () => toast.error("Could not sign in. Try again."),
  });

  return (
    <div className="max-w-sm mx-auto mt-16 p-6 w-full">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">
          <span className="text-primary">Waka</span>
          <span className="text-foreground">2Gether</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Share the ride. Share the cost.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((d) => mutation.mutate(d))}
        className="space-y-4 bg-card border border-border rounded-xl p-5"
      >
        <div>
          <Label htmlFor="phone">Phone number</Label>
          <div className="mt-1 flex">
            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
              +237
            </span>
            <Input
              id="phone"
              type="tel"
              inputMode="numeric"
              className="rounded-l-none"
              placeholder="670000000"
              {...register("phone")}
            />
          </div>
          {errors.phone && (
            <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            className="mt-1"
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-red-600 mt-1">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full h-11"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground mt-4">
        New here?{" "}
        <Link to="/register" className="text-primary font-medium">
          Create account
        </Link>
      </p>
    </div>
  );
}
