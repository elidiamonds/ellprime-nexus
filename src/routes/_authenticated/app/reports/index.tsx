import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useBranches, useCurrency } from "@/lib/company-data";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/app/reports/")({
  head: () => ({
    meta: [
      { title: "Reports | Ellprime IT Services" },
      { name: "description", content: "Sales totals by day and payment method." },
    ],
  }),
  component: ReportsPage,
});

type SaleRow = {
  id: string; total: number; subtotal: number; tax: number; discount: number;
  payment_method: string; created_at: string; branch_id: string; receipt_number: string; status: string;
};

function ReportsPage() {
  const { company } = useAuth();
  const money = useCurrency();
  const { data: branches = [] } = useBranches();
  const [days, setDays] = useState("30");
  const since = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - Number(days || 30));
    return d.toISOString();
  }, [days]);

  const sales = useQuery({
    queryKey: ["sales-report", company?.id, days],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("id,total,subtotal,tax,discount,payment_method,created_at,branch_id,receipt_number,status")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as SaleRow[];
    },
  });

  const rows = (sales.data ?? []).filter((s) => s.status !== "void");
  const total = rows.reduce((s, r) => s + Number(r.total), 0);
  const tax = rows.reduce((s, r) => s + Number(r.tax), 0);
  const byPay = new Map<string, number>();
  for (const r of rows) byPay.set(r.payment_method, (byPay.get(r.payment_method) ?? 0) + Number(r.total));
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "—";

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
            <p className="text-sm text-muted-foreground mt-1">Completed sales in the selected window.</p>
          </div>
          <div>
            <Label>Window</Label>
            <select className="mt-1 flex h-9 rounded-md border border-input bg-transparent px-3 text-sm" value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="1">Today-ish (24h)</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="365">12 months</option>
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4"><div className="text-xs text-muted-foreground">Sales</div><div className="text-2xl font-semibold">{money(total)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Receipts</div><div className="text-2xl font-semibold">{rows.length}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Tax collected</div><div className="text-2xl font-semibold">{money(tax)}</div></Card>
        </div>
        <Card className="p-4">
          <h2 className="font-medium mb-2">By payment method</h2>
          <ul className="text-sm space-y-1">
            {[...byPay.entries()].map(([k, v]) => (
              <li key={k} className="flex justify-between"><span className="capitalize">{k}</span><span>{money(v)}</span></li>
            ))}
            {byPay.size === 0 && <li className="text-muted-foreground">No sales in this window.</li>}
          </ul>
        </Card>
        <div className="rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left"><tr>
              <th className="px-4 py-2 font-medium">Receipt</th>
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Branch</th>
              <th className="px-4 py-2 font-medium">Pay</th>
              <th className="px-4 py-2 font-medium text-right">Total</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-2 font-mono text-xs">{r.receipt_number}</td>
                  <td className="px-4 py-2">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2">{branchName(r.branch_id)}</td>
                  <td className="px-4 py-2 capitalize">{r.payment_method}</td>
                  <td className="px-4 py-2 text-right">{money(Number(r.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
