import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, superAdminNav } from "@/components/admin-shell";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Megaphone } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/announcements/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    if (!(roles ?? []).some((r) => r.role === "super_admin")) throw redirect({ to: "/app" });
    return { userId: data.user.id };
  },
  component: AnnouncementsPage,
});

function AnnouncementsPage() {
  const qc = useQueryClient();
  const { userId } = Route.useRouteContext();
  const [form, setForm] = useState({ title: "", body: "", severity: "info" });
  const [busy, setBusy] = useState(false);

  const { data: items } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["announcements"] });
      toast.success("Announcement deleted");
    },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.from("announcements").insert({
        title: form.title,
        body: form.body,
        severity: form.severity,
        created_by: userId,
      });
      if (error) throw error;
      setForm({ title: "", body: "", severity: "info" });
      qc.invalidateQueries({ queryKey: ["announcements"] });
      toast.success("Announcement broadcast");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell items={superAdminNav}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Announcements</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Broadcast platform-wide messages to all tenants.
          </p>
        </div>

        <form onSubmit={submit} className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="body">Message</Label>
            <Textarea id="body" required rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="severity">Severity</Label>
            <select
              id="severity"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Broadcast
          </Button>
        </form>

        <div className="space-y-3">
          {(items ?? []).length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              <Megaphone className="mx-auto h-6 w-6 mb-2" />
              No announcements yet.
            </div>
          )}
          {(items ?? []).map((a) => (
            <div key={a.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{a.title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground capitalize">
                      {a.severity}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{a.body}</p>
                  <div className="text-xs text-muted-foreground mt-2">
                    {new Date(a.created_at).toLocaleString()}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => del.mutate(a.id)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
