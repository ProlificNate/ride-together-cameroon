import { createFileRoute } from "@tanstack/react-router";
import { SignIn } from "@clerk/clerk-react";

export const Route = createFileRoute("/_auth/login/$")({
  component: LoginPage,
});

function LoginPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-brand-dark">Waka2Gether</h1>
        <p className="text-muted-foreground mt-2">
          Your ride-sharing community in Cameroon
        </p>
      </div>
      <SignIn routing="path" path="/login" afterSignInUrl="/" signUpUrl="/register" />
    </div>
  );
}
