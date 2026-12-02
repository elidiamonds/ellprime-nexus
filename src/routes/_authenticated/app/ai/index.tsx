import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useCurrency, useProducts, useStock } from "@/lib/company-data";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/app/ai/")({
  head: () => ({
    meta: [
      { title: "Operations AI | Ellprime IT Services" },
      { name: "description", content: "Sales trend, stock risk and operating recommendations." },
    ],
  }),
  component: AiPage,
});

type Sale = { total: number; created_at: string; status: string };

function AiPage() {
  const { company } = useAuth();
  const money = useCurrency();
  const { data: products = [] } = useProducts();
  const { data: stock = [] } = useStock();
  const sales = useQuery({
    queryKey: ["ai-sales", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 14);
      const { data, error } = await supabase
        .from("sales")
        .select("total,created_at,status")
        .gte("created_at", since.toISOString());
      if (error) throw error;
      return (data ?? []) as Sale[];
    },
  });

  const rows = (sales.data ?? []).filter((s) => s.status !== "void");
  const mid = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let recent = 0;
  let prior = 0;
  for (const s of rows) {
    const t = new Date(s.created_at).getTime();
    if (t >= mid) recent += Number(s.total);
    else prior += Number(s.total);
  }
  const delta = prior === 0 ? null : ((recent - prior) / prior) * 100;
  const qty = new Map<string, number>();
  for (const row of stock) qty.set(row.product_id, (qty.get(row.product_id) ?? 0) + Number(row.quantity));
  const low = products.filter((p) => p.is_active && (qty.get(p.id) ?? 0) <= Number(p.reorder_level ?? 0));
  const daily = recent / 7;
  const notes: string[] = [];
  if (delta === null) notes.push("Not enough history yet. Record sales for two weeks to compare momentum.");
  else if (delta <= -15) notes.push(`Sales are down ${Math.abs(delta).toFixed(0)}% versus the previous 7 days. Review pricing, stockouts, and staffing on slow days.`);
  else if (delta >= 15) notes.push(`Sales are up ${delta.toFixed(0)}% versus the previous 7 days. Check whether fast movers need a reorder before the weekend.`);
  else notes.push("Sales are roughly flat week over week. Focus on margin: raise prices only where cost has moved, and cut slow stock.");
  if (low.length) notes.push(`${low.length} product${low.length === 1 ? "" : "s"} at or below reorder. Receiving stock now avoids lost sales.`);
  else if (products.length) notes.push("No products are under their reorder level.");
  if (daily > 0) notes.push(`Recent run-rate is about ${money(daily)} per day. A 30-day outlook at this pace is ${money(daily * 30)}, before new expenses.`);

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Operations assistant</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Recommendations are calculated from this company's own sales and stock. No data is sent to an outside model.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4"><div className="text-xs text-muted-foreground">Last 7 days</div><div className="text-2xl font-semibold">{money(recent)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Prior 7 days</div><div className="text-2xl font-semibold">{money(prior)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Change</div><div className="text-2xl font-semibold">{delta === null ? "—" : `${delta >= 0 ? "+" : ""}${delta.toFixed(0)}%`}</div></Card>
        </div>
        <Card className="p-5 space-y-3">
          {notes.map((n) => <p key={n} className="text-sm">{n}</p>)}
        </Card>
        {low.length > 0 && (
          <Card className="p-5">
            <h2 className="font-medium mb-2">Reorder list</h2>
            <ul className="text-sm space-y-1">
              {low.slice(0, 12).map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <span>{p.name}</span>
                  <span className="text-muted-foreground">{qty.get(p.id) ?? 0} on hand · reorder {p.reorder_level}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
