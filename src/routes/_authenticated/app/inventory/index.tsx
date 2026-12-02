import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useBranches, useProducts, useStock } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/inventory/")({
  head: () => ({
    meta: [
      { title: "Inventory | Ellprime IT Services" },
      { name: "description", content: "Branch stock levels and adjustments." },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  const { company } = useAuth();
  const qc = useQueryClient();
  const { data: branches = [] } = useBranches();
  const { data: products = [] } = useProducts();
  const [branchId, setBranchId] = useState("");
  const effectiveBranch = branchId || branches[0]?.id || "";
  const { data: stock = [], isLoading } = useStock(effectiveBranch || null);
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("1");
  const [note, setNote] = useState("");

  const qtyMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const row of stock) m.set(row.product_id, Number(row.quantity));
    return m;
  }, [stock]);

  const adjust = useMutation({
    mutationFn: async (direction: 1 | -1) => {
      if (!company) throw new Error("No company");
      if (!effectiveBranch) throw new Error("Create a branch first");
      if (!productId) throw new Error("Choose a product");
      const amount = Number(qty);
      if (!amount || amount <= 0) throw new Error("Quantity must be greater than zero");
      const delta = direction * amount;
      const { error: upErr } = await supabase.from("branch_stock").upsert(
        {
          company_id: company.id,
          branch_id: effectiveBranch,
          product_id: productId,
          quantity: (qtyMap.get(productId) ?? 0) + delta,
        },
        { onConflict: "branch_id,product_id" },
      );
      if (upErr) throw upErr;
      const { error: mvErr } = await supabase.from("stock_movements").insert({
        company_id: company.id,
        branch_id: effectiveBranch,
        product_id: productId,
        movement_type: direction > 0 ? "receive" : "adjust",
        quantity: delta,
        note: note.trim() || null,
      });
      if (mvErr) throw mvErr;
    },
    onSuccess: () => {
      toast.success("Stock updated");
      setNote("");
      qc.invalidateQueries({ queryKey: ["branch_stock"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
            <p className="text-sm text-muted-foreground mt-1">On-hand quantity for one branch at a time.</p>
          </div>
          <div>
            <Label>Branch</Label>
            <select
              className="mt-1 flex h-9 rounded-md border border-input bg-transparent px-3 text-sm"
              value={effectiveBranch}
              onChange={(e) => setBranchId(e.target.value)}
            >
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
        </div>

        <Card className="p-4 grid gap-3 sm:grid-cols-4 sm:items-end">
          <div className="sm:col-span-2">
            <Label>Product</Label>
            <select
              className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">Select…</option>
              {products.filter((p) => p.is_active).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Quantity</Label>
            <Input value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => adjust.mutate(1)} disabled={adjust.isPending}>Receive</Button>
            <Button variant="outline" onClick={() => adjust.mutate(-1)} disabled={adjust.isPending}>Remove</Button>
          </div>
          <div className="sm:col-span-4">
            <Label>Note</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Delivery, count correction…" />
          </div>
        </Card>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 font-medium">On hand</th>
                  <th className="px-4 py-2 font-medium">Reorder at</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const q = qtyMap.get(p.id) ?? 0;
                  const low = q <= Number(p.reorder_level ?? 0);
                  return (
                    <tr key={p.id} className="border-t border-border">
                      <td className="px-4 py-2">{p.name}</td>
                      <td className={`px-4 py-2 ${low ? "text-destructive font-medium" : ""}`}>{q} {p.unit}</td>
                      <td className="px-4 py-2 text-muted-foreground">{p.reorder_level}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
