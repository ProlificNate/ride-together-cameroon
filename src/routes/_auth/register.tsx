import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerUser } from "@/api/auth";
import { authStore } from "@/store/authStore";
import { toast } from "sonner";

const schema = z
  .object({
    name: z.string().min(2, "Enter your full name"),
    phone: z.string().min(9, "Enter at least 9 digits"),
    password: z.string().min(6, "Min 6 characters"),
    confirm: z.string().min(6),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords don't match",
    path: ["confirm"],
  });
type FormData = z.infer<typeof schema>;

export const Route = createFileRoute("/_auth/register")({
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (d: FormData) =>
      registerUser({ name: d.name, phone: `+237${d.phone}`, password: d.password }),
    onSuccess: (res) => {
      authStore.getState().setSession(res.user, res.token);
      navigate({ to: "/verify-phone" });
    },
    onError: () => toast.error("Could not create account."),
  });

  return (
    <div className="max-w-sm mx-auto mt-12 p-6 w-full">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold">
          <span className="text-primary">Waka</span>
          <span className="text-foreground">2Gether</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Create your account</p>
      </div>

      <form
        onSubmit={handleSubmit((d) => mutation.mutate(d))}
        className="space-y-4 bg-card border border-border rounded-xl p-5"
      >
        <div>
          <Label htmlFor="name">Full name</Label>
          <Input id="name" className="mt-1" {...register("name")} />
          {errors.name && (
            <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="phone">Phone</Label>
          <div className="mt-1 flex">
            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
              +237
            </span>
            <Input
              id="phone"
              type="tel"
              inputMode="numeric"
              className="rounded-l-none"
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
            <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            className="mt-1"
            {...register("confirm")}
          />
          {errors.confirm && (
            <p className="text-xs text-red-600 mt-1">{errors.confirm.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full h-11" disabled={mutation.isPending}>
          {mutation.isPending ? "Creating..." : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground mt-4">
        Already have an account?{" "}
        <Link to="/login" className="text-primary font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
