import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, superAdminNav } from "@/components/admin-shell";
import { useQuery } from "@tanstack/react-query";
import { Building2, Users, DollarSign, TrendingUp, AlertTriangle, Activity } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    const isSuper = (roles ?? []).some((r) => r.role === "super_admin");
    if (!isSuper) throw redirect({ to: "/app" });
  },
  component: AdminOverview,
});

function AdminOverview() {
  const { data: stats } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: async () => {
      const [companies, users, active, suspended, expiring] = await Promise.all([
        supabase.from("companies").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase
          .from("companies")
          .select("id", { count: "exact", head: true })
          .eq("subscription_status", "active"),
        supabase
          .from("companies")
          .select("id", { count: "exact", head: true })
          .eq("subscription_status", "suspended"),
        supabase
          .from("companies")
          .select("id", { count: "exact", head: true })
          .lte("subscription_expires_at", new Date(Date.now() + 7 * 864e5).toISOString()),
      ]);
      return {
        companies: companies.count ?? 0,
        users: users.count ?? 0,
        active: active.count ?? 0,
        suspended: suspended.count ?? 0,
        expiring: expiring.count ?? 0,
      };
    },
  });

  const { data: recent } = useQuery({
    queryKey: ["recent-companies"],
    queryFn: async () => {
      const { data } = await supabase
        .from("companies")
        .select("id, name, subscription_status, subscription_plan, created_at")
        .order("created_at", { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });

  return (
    <AdminShell items={superAdminNav}>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Platform overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Ellprime Super Admin — monitor tenants, subscriptions and platform health.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard label="Total companies" value={stats?.companies ?? 0} icon={<Building2 />} />
          <StatCard label="Total users" value={stats?.users ?? 0} icon={<Users />} />
          <StatCard label="Active subscriptions" value={stats?.active ?? 0} icon={<TrendingUp />} tone="success" />
          <StatCard label="Suspended" value={stats?.suspended ?? 0} icon={<AlertTriangle />} tone="warning" />
          <StatCard label="Expiring in 7 days" value={stats?.expiring ?? 0} icon={<DollarSign />} tone="info" />
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Recent companies</h2>
              <p className="text-xs text-muted-foreground">Latest registrations on the platform.</p>
            </div>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="divide-y divide-border">
            {(recent ?? []).length === 0 && (
              <div className="p-6 text-sm text-muted-foreground text-center">No companies yet.</div>
            )}
            {(recent ?? []).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(c.created_at).toLocaleDateString()} · {c.subscription_plan}
                  </div>
                </div>
                <StatusBadge status={c.subscription_status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone = "default",
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone?: "default" | "success" | "warning" | "info";
}) {
  const toneMap = {
    default: "bg-accent text-accent-foreground",
    success: "bg-[oklch(0.92_0.06_155)] text-[oklch(0.35_0.1_155)]",
    warning: "bg-[oklch(0.95_0.08_75)] text-[oklch(0.35_0.1_75)]",
    info: "bg-[oklch(0.94_0.05_240)] text-[oklch(0.35_0.1_240)]",
  };
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        <div className={`grid h-8 w-8 place-items-center rounded-md ${toneMap[tone]}`}>
          {icon}
        </div>
      </div>
      <div className="mt-3 text-2xl font-semibold">{value}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-success/15 text-success",
    trial: "bg-info/15 text-info",
    suspended: "bg-warning/20 text-warning-foreground",
    expired: "bg-destructive/15 text-destructive",
    cancelled: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}
