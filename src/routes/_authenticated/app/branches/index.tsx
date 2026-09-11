import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useBranches, type Branch } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Store, Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/branches/")({
  head: () => ({
    meta: [
      { title: "Branches | Ellprime IT Services" },
      { name: "description", content: "Create and manage the shops and locations of your business." },
      { property: "og:title", content: "Branches | Ellprime IT Services" },
      { property: "og:description", content: "Create and manage the shops and locations of your business." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BranchesPage,
});

const empty = { name: "", code: "", address: "", phone: "" };

function BranchesPage() {
  const { company, roles } = useAuth();
  const qc = useQueryClient();
  const { data: branches = [], isLoading } = useBranches();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [form, setForm] = useState(empty);
  const canManage = roles.includes("company_admin");

  const save = useMutation({
    mutationFn: async () => {
      if (!company) throw new Error("No company");
      if (!form.name.trim()) throw new Error("Branch name is required");
      const payload = {
        company_id: company.id,
        name: form.name.trim(),
        code: form.code.trim() || null,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
      };
      if (editing) {
        const { error } = await supabase.from("branches").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("branches").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Branch updated" : "Branch created");
      setOpen(false);
      setEditing(null);
      setForm(empty);
      qc.invalidateQueries({ queryKey: ["branches"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleActive = useMutation({
    mutationFn: async (b: Branch) => {
      const { error } = await supabase
        .from("branches")
        .update({ is_active: !b.is_active })
        .eq("id", b.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["branches"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Branches</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Every sale, stock level and staff member belongs to a branch.
            </p>
          </div>
          {canManage && (
            <Dialog
              open={open}
              onOpenChange={(o) => {
                setOpen(o);
                if (!o) {
                  setEditing(null);
                  setForm(empty);
                }
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4" /> New branch
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editing ? "Edit branch" : "New branch"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="b-name">Name</Label>
                    <Input
                      id="b-name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Main Store"
                    />
                  </div>
                  <div>
                    <Label htmlFor="b-code">Short code</Label>
                    <Input
                      id="b-code"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      placeholder="MAIN"
                    />
                  </div>
                  <div>
                    <Label htmlFor="b-addr">Address</Label>
                    <Input
                      id="b-addr"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="b-phone">Phone</Label>
                    <Input
                      id="b-phone"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={() => save.mutate()} disabled={save.isPending}>
                    {save.isPending ? "Saving…" : "Save branch"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : branches.length === 0 ? (
          <Card className="p-10 text-center">
            <Store className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="mt-3 font-medium">No branches yet</p>
            <p className="text-sm text-muted-foreground">
              Add your first shop location to start selling.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {branches.map((b) => (
              <Card key={b.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{b.name}</span>
                      {b.code && <Badge variant="secondary">{b.code}</Badge>}
                      {!b.is_active && <Badge variant="outline">Inactive</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {b.address || "No address"}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">{b.phone || "—"}</p>
                  </div>
                  {canManage && (
                    <div className="flex flex-col gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(b);
                          setForm({
                            name: b.name,
                            code: b.code ?? "",
                            address: b.address ?? "",
                            phone: b.phone ?? "",
                          });
                          setOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleActive.mutate(b)}>
                        {b.is_active ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
