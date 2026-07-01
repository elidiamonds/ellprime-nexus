import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, superAdminNav } from "@/components/admin-shell";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/routes/_authenticated/admin/index";

export const Route = createFileRoute("/_authenticated/admin/users/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    if (!(roles ?? []).some((r) => r.role === "super_admin")) throw redirect({ to: "/app" });
  },
  component: UsersPage,
});

function UsersPage() {
  const { data: users } = useQuery({
    queryKey: ["all-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, created_at, companies(name, subscription_status)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  return (
    <AdminShell items={superAdminNav}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground mt-1">All users across the platform.</p>
        </div>
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(users ?? []).length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No users yet.</td></tr>
              )}
              {(users ?? []).map((u) => {
                const company = Array.isArray(u.companies) ? u.companies[0] : u.companies;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.full_name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">{company?.name ?? <span className="text-muted-foreground italic">No company</span>}</td>
                    <td className="px-4 py-3">{company ? <StatusBadge status={company.subscription_status} /> : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
