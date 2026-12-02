import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/customers/")({
  head: () => ({
    meta: [
      { title: "Customers | Ellprime IT Services" },
      { name: "description", content: "People and businesses you sell to." },
    ],
  }),
  component: CustomersPage,
});

type Customer = { id: string; name: string; phone: string | null; email: string | null; notes: string | null };

function CustomersPage() {
  const { company } = useAuth();
  const qc = useQueryClient();
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("*").order("name");
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      if (!company) throw new Error("No company");
      if (!name.trim()) throw new Error("Name is required");
      const { error } = await supabase.from("customers").insert({
        company_id: company.id,
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Customer added");
      setName(""); setPhone(""); setEmail("");
      qc.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground mt-1">Optional contacts you can attach to future sales.</p>
        </div>
        <Card className="p-4 grid gap-3 sm:grid-cols-4 sm:items-end">
          <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <Button onClick={() => save.mutate()} disabled={save.isPending}><Plus className="h-4 w-4" /> Add</Button>
        </Card>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : customers.length === 0 ? (
          <Card className="p-10 text-center text-sm text-muted-foreground">No customers yet.</Card>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left"><tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Phone</th>
                <th className="px-4 py-2 font-medium">Email</th>
              </tr></thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="px-4 py-2">{c.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{c.phone || "—"}</td>
                    <td className="px-4 py-2 text-muted-foreground">{c.email || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
