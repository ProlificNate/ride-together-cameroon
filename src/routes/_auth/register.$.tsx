import { createFileRoute } from "@tanstack/react-router";
import { SignUp } from "@clerk/clerk-react";

export const Route = createFileRoute("/_auth/register/$")({
  component: RegisterPage,
});

function RegisterPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-brand-dark">Waka2Gether</h1>
        <p className="text-muted-foreground mt-2">
          Join the ride-sharing community
        </p>
      </div>
      <SignUp routing="path" path="/register" afterSignUpUrl="/onboarding" signInUrl="/login" />
    </div>
  );
}
