import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ROLE_OPTIONS, roleLabel, useBranches } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/staff/")({
  head: () => ({
    meta: [
      { title: "Staff | Ellprime IT Services" },
      { name: "description", content: "Invite cashiers, managers and other staff." },
    ],
  }),
  component: StaffPage,
});

type Invite = {
  id: string; email: string; role: string; code: string; expires_at: string; accepted_at: string | null; branch_id: string | null;
};

function StaffPage() {
  const { company, roles, user } = useAuth();
  const qc = useQueryClient();
  const { data: branches = [] } = useBranches();
  const canInvite = roles.includes("company_admin");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof ROLE_OPTIONS)[number]>("cashier");
  const [branchId, setBranchId] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const invites = useQuery({
    queryKey: ["staff_invites", company?.id],
    enabled: !!company?.id && canInvite,
    queryFn: async () => {
      const { data, error } = await supabase.from("staff_invites").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Invite[];
    },
  });

  const createInvite = useMutation({
    mutationFn: async () => {
      if (!company || !user) throw new Error("No company");
      if (!email.trim()) throw new Error("Email is required");
      const code = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await supabase.from("staff_invites").insert({
        company_id: company.id,
        email: email.trim().toLowerCase(),
        role,
        code,
        branch_id: branchId || null,
        created_by: user.id,
        expires_at: expires,
      });
      if (error) throw error;
      return code;
    },
    onSuccess: (code) => {
      toast.success(`Invite code ${code}`);
      setEmail("");
      qc.invalidateQueries({ queryKey: ["staff_invites"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const accept = useMutation({
    mutationFn: async () => {
      const code = joinCode.trim();
      if (!code) throw new Error("Enter the invite code");
      const { error } = await supabase.rpc("accept_staff_invite", { _code: code });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("You joined the company. Refresh if menus do not update.");
      setJoinCode("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Staff</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Share an invite code. The person signs in, then redeems it here.
          </p>
        </div>

        <Card className="p-4 space-y-3">
          <h2 className="font-medium">Join with a code</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Invite code" />
            <Button onClick={() => accept.mutate()} disabled={accept.isPending}>Accept invite</Button>
          </div>
        </Card>

        {canInvite && (
          <Card className="p-4 grid gap-3 sm:grid-cols-4 sm:items-end">
            <div className="sm:col-span-2"><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div>
              <Label>Role</Label>
              <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
                {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
              </select>
            </div>
            <div>
              <Label>Branch</Label>
              <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="">Any</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <Button onClick={() => createInvite.mutate()} disabled={createInvite.isPending}>Create invite</Button>
          </Card>
        )}

        {canInvite && (
          invites.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left"><tr>
                  <th className="px-4 py-2 font-medium">Email</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium">Code</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr></thead>
                <tbody>
                  {(invites.data ?? []).map((inv) => (
                    <tr key={inv.id} className="border-t border-border">
                      <td className="px-4 py-2">{inv.email}</td>
                      <td className="px-4 py-2">{roleLabel(inv.role)}</td>
                      <td className="px-4 py-2 font-mono">{inv.code}</td>
                      <td className="px-4 py-2">
                        <Badge variant={inv.accepted_at ? "secondary" : "outline"}>
                          {inv.accepted_at ? "Accepted" : "Pending"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </AdminShell>
  );
}
