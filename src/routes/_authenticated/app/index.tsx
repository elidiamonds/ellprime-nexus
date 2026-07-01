import { createFileRoute } from "@tanstack/react-router";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { useAuth } from "@/lib/auth-context";
import { Building2, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/")({
  component: CompanyDashboard,
});

function CompanyDashboard() {
  const { profile, company } = useAuth();
  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">
            Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {company
              ? `You're signed in to ${company.name}.`
              : "You don't have a company workspace yet."}
          </p>
        </div>

        {!company ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center bg-card">
            <Building2 className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h2 className="font-semibold">No company workspace linked</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Ask your company administrator to invite you, or register a new company from the
              home page to get started.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold">Company workspace coming online</h2>
                <p className="text-sm text-muted-foreground">
                  POS, inventory, branches, staff and reporting will unlock in the next
                  iteration. For now, review your company profile.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
