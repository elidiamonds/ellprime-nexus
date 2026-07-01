import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, superAdminNav } from "@/components/admin-shell";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/admin/audit/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    if (!(roles ?? []).some((r) => r.role === "super_admin")) throw redirect({ to: "/app" });
  },
  component: AuditPage,
});

function AuditPage() {
  const { data: logs } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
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
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Audit logs</h1>
          <p className="text-sm text-muted-foreground mt-1">Recent platform activity across all tenants.</p>
        </div>
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Company</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(logs ?? []).length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No activity yet.</td></tr>
              )}
              {(logs ?? []).map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 font-medium">{l.action}</td>
                  <td className="px-4 py-3">{l.entity_type ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{l.actor_id?.slice(0, 8) ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{l.company_id?.slice(0, 8) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
