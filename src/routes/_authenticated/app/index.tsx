import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { useAuth } from "@/lib/auth-context";
import { useBranches, useCurrency, useProducts, useStock } from "@/lib/company-data";
import { supabase } from "@/integrations/supabase/client";
import { Building2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Ellprime IT Services" },
      { name: "description", content: "Company sales, stock and branch overview." },
    ],
  }),
  component: CompanyDashboard,
});

function CompanyDashboard() {
  const { profile, company } = useAuth();
  const money = useCurrency();
  const { data: branches = [] } = useBranches();
  const { data: products = [] } = useProducts();
  const { data: stock = [] } = useStock();
  const sales = useQuery({
    queryKey: ["sales-summary", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from("sales")
        .select("total, created_at, status")
        .gte("created_at", since.toISOString())
        .neq("status", "void");
      if (error) throw error;
      return data ?? [];
    },
  });
  const today = sales.data ?? [];
  const todayTotal = today.reduce((s, r) => s + Number(r.total ?? 0), 0);
  const qtyByProduct = new Map<string, number>();
  for (const row of stock) {
    qtyByProduct.set(row.product_id, (qtyByProduct.get(row.product_id) ?? 0) + Number(row.quantity));
  }
  const low = products.filter((p) => (qtyByProduct.get(p.id) ?? 0) <= Number(p.reorder_level ?? 0));

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">
            Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {company ? `You're signed in to ${company.name}.` : "You don't have a company workspace yet."}
          </p>
        </div>

        {!company ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center bg-card">
            <Building2 className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <h2 className="font-semibold">No company workspace linked</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Ask your company administrator to invite you, or register a new company from the home page.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Today's sales" value={money(todayTotal)} hint={`${today.length} receipts`} />
              <Stat label="Products" value={String(products.length)} hint="Active catalog" />
              <Stat label="Branches" value={String(branches.filter((b) => b.is_active).length)} hint="Open locations" />
              <Stat label="Low stock" value={String(low.length)} hint="At or below reorder" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/app/pos"><Button>Open point of sale</Button></Link>
              <Link to="/app/products"><Button variant="outline">Add products</Button></Link>
              <Link to="/app/inventory"><Button variant="outline">Adjust stock</Button></Link>
            </div>
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-primary" />
                <h2 className="font-semibold">Needs attention</h2>
              </div>
              {low.length === 0 ? (
                <p className="text-sm text-muted-foreground">No products are below their reorder level.</p>
              ) : (
                <ul className="text-sm space-y-1">
                  {low.slice(0, 8).map((p) => (
                    <li key={p.id} className="flex justify-between gap-4">
                      <span>{p.name}</span>
                      <span className="text-muted-foreground">{qtyByProduct.get(p.id) ?? 0} {p.unit}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{hint}</div>
    </div>
  );
}
