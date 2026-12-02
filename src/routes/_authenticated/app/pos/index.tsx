import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useBranches, useCurrency, useProducts } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/pos/")({
  head: () => ({
    meta: [
      { title: "Point of Sale | Ellprime IT Services" },
      { name: "description", content: "Ring up a sale and update branch stock." },
    ],
  }),
  component: PosPage,
});

type Line = { product_id: string; product_name: string; unit_price: number; quantity: number; tax_rate: number };

function PosPage() {
  const money = useCurrency();
  const qc = useQueryClient();
  const { data: branches = [] } = useBranches();
  const { data: products = [] } = useProducts();
  const [branchId, setBranchId] = useState("");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [pay, setPay] = useState("cash");
  const [paid, setPaid] = useState("");
  const [discount, setDiscount] = useState("0");
  const effectiveBranch = branchId || branches[0]?.id || "";

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const active = products.filter((p) => p.is_active);
    if (!q) return active.slice(0, 8);
    return active.filter((p) =>
      p.name.toLowerCase().includes(q) || (p.sku ?? "").toLowerCase().includes(q) || (p.barcode ?? "").toLowerCase().includes(q),
    ).slice(0, 8);
  }, [products, query]);

  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const tax = lines.reduce((s, l) => s + l.unit_price * l.quantity * (l.tax_rate / 100), 0);
  const total = Math.max(subtotal - (Number(discount) || 0) + tax, 0);

  function addProduct(p: (typeof products)[number]) {
    setLines((prev) => {
      const hit = prev.find((l) => l.product_id === p.id);
      if (hit) return prev.map((l) => l.product_id === p.id ? { ...l, quantity: l.quantity + 1 } : l);
      return [...prev, {
        product_id: p.id, product_name: p.name, unit_price: Number(p.price), quantity: 1, tax_rate: Number(p.tax_rate),
      }];
    });
    setQuery("");
  }

  const checkout = useMutation({
    mutationFn: async () => {
      if (!effectiveBranch) throw new Error("Create a branch before selling");
      if (lines.length === 0) throw new Error("Add at least one item");
      const clientUuid = crypto.randomUUID();
      const { data, error } = await supabase.rpc("checkout_sale", {
        _branch_id: effectiveBranch,
        _client_uuid: clientUuid,
        _items: lines,
        _payment_method: pay,
        _amount_paid: Number(paid) || total,
        _discount: Number(discount) || 0,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Sale recorded");
      setLines([]);
      setPaid("");
      setDiscount("0");
      qc.invalidateQueries({ queryKey: ["branch_stock"] });
      qc.invalidateQueries({ queryKey: ["sales-summary"] });
      qc.invalidateQueries({ queryKey: ["sales-report"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Point of sale</h1>
              <p className="text-sm text-muted-foreground mt-1">Search a product, then take payment.</p>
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
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, SKU or barcode" />
          <div className="grid gap-2">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addProduct(p)}
                className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-left text-sm hover:bg-muted/40"
              >
                <span>{p.name}</span>
                <span className="text-muted-foreground">{money(Number(p.price))}</span>
              </button>
            ))}
          </div>
        </div>
        <Card className="lg:col-span-2 p-4 space-y-3">
          <h2 className="font-semibold">Ticket</h2>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {lines.map((l) => (
                <li key={l.product_id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{l.product_name}</span>
                  <span className="flex items-center gap-2">
                    <button type="button" className="h-6 w-6 rounded border" onClick={() => setLines((prev) => prev.flatMap((x) => x.product_id !== l.product_id ? [x] : x.quantity <= 1 ? [] : [{ ...x, quantity: x.quantity - 1 }]))}>−</button>
                    {l.quantity}
                    <button type="button" className="h-6 w-6 rounded border" onClick={() => setLines((prev) => prev.map((x) => x.product_id === l.product_id ? { ...x, quantity: x.quantity + 1 } : x))}>+</button>
                    <span className="w-20 text-right">{money(l.unit_price * l.quantity)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="text-sm space-y-1 border-t border-border pt-3">
            <Row k="Subtotal" v={money(subtotal)} />
            <Row k="Tax" v={money(tax)} />
            <div className="flex items-center justify-between gap-2">
              <span>Discount</span>
              <Input className="w-28 h-8" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className="flex justify-between font-semibold"><span>Total</span><span>{money(total)}</span></div>
          </div>
          <div>
            <Label>Payment</Label>
            <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={pay} onChange={(e) => setPay(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          <div>
            <Label>Amount received</Label>
            <Input value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={total.toFixed(2)} />
          </div>
          <Button className="w-full" onClick={() => checkout.mutate()} disabled={checkout.isPending || lines.length === 0}>
            {checkout.isPending ? "Saving…" : "Complete sale"}
          </Button>
        </Card>
      </div>
    </AdminShell>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>;
}
