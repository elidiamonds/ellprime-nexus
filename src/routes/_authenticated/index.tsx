import { createFileRoute, redirect } from "@tanstack/react-router";

// Root of the app — decide where to send the user based on their role.
// Handled by auth-context: we route to /admin (super admin) or /app (company).
export const Route = createFileRoute("/_authenticated/")({
  beforeLoad: () => {
    throw redirect({ to: "/app" });
  },
});
