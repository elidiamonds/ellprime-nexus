import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useBranches, useCurrency } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/accounting/")({
  head: () => ({
    meta: [
      { title: "Accounting | Ellprime IT Services" },
      { name: "description", content: "Profit worksheet from sales, cost and expenses." },
    ],
  }),
  component: AccountingPage,
});

const CATEGORIES = ["Rent", "Payroll", "Utilities", "Supplies", "Marketing", "Transport", "Other"];

type Expense = {
  id: string;
  category: string;
  amount: number;
  occurred_on: string;
  note: string | null;
  branch_id: string | null;
};

type SaleItem = { quantity: number; unit_price: number; product_id: string | null; sale_id: string };
type Sale = { id: string; total: number; tax: number; status: string; created_at: string };

function AccountingPage() {
  const { company, roles, user } = useAuth();
  const money = useCurrency();
  const qc = useQueryClient();
  const { data: branches = [] } = useBranches();
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [branchId, setBranchId] = useState("");
  const canWrite = roles.some((r) =>
    ["company_admin", "branch_manager", "supervisor", "accountant", "inventory_officer", "store_keeper"].includes(r),
  );

  const sheet = useQuery({
    queryKey: ["worksheet", company?.id, from, to],
    enabled: !!company?.id,
    queryFn: async () => {
      const start = new Date(from + "T00:00:00").toISOString();
      const end = new Date(to + "T23:59:59").toISOString();
      const [salesRes, itemsRes, productsRes, expensesRes] = await Promise.all([
        supabase.from("sales").select("id,total,tax,status,created_at").gte("created_at", start).lte("created_at", end),
        supabase.from("sale_items").select("quantity,unit_price,product_id,sale_id"),
        supabase.from("products").select("id,cost_price"),
        supabase.from("expenses").select("id,category,amount,occurred_on,note,branch_id").gte("occurred_on", from).lte("occurred_on", to).order("occurred_on", { ascending: false }),
      ]);
      if (salesRes.error) throw salesRes.error;
      if (itemsRes.error) throw itemsRes.error;
      if (productsRes.error) throw productsRes.error;
      if (expensesRes.error) throw expensesRes.error;
      return {
        sales: (salesRes.data ?? []) as Sale[],
        items: (itemsRes.data ?? []) as SaleItem[],
        costs: new Map((productsRes.data ?? []).map((p) => [p.id as string, Number(p.cost_price ?? 0)])),
        expenses: (expensesRes.data ?? []) as Expense[],
      };
    },
  });

  const totals = useMemo(() => {
    const sales = (sheet.data?.sales ?? []).filter((s) => s.status !== "void");
    const saleIds = new Set(sales.map((s) => s.id));
    const revenue = sales.reduce((n, s) => n + Number(s.total), 0);
    const tax = sales.reduce((n, s) => n + Number(s.tax), 0);
    let cogs = 0;
    for (const item of sheet.data?.items ?? []) {
      if (!saleIds.has(item.sale_id) || !item.product_id) continue;
      cogs += Number(item.quantity) * (sheet.data?.costs.get(item.product_id) ?? 0);
    }
    const expenses = sheet.data?.expenses ?? [];
    const opex = expenses.reduce((n, e) => n + Number(e.amount), 0);
    return { revenue, tax, cogs, opex, gross: revenue - cogs, net: revenue - cogs - opex, expenses };
  }, [sheet.data]);

  const add = useMutation({
    mutationFn: async () => {
      if (!company) throw new Error("No company");
      const value = Number(amount);
      if (!value || value < 0) throw new Error("Enter an amount");
      const { error } = await supabase.from("expenses").insert({
        company_id: company.id,
        branch_id: branchId || null,
        category,
        amount: value,
        occurred_on: to,
        note: note.trim() || null,
        created_by: user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Expense recorded");
      setAmount("");
      setNote("");
      qc.invalidateQueries({ queryKey: ["worksheet"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Accounting worksheet</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Revenue from completed sales, estimated cost from product cost prices, and operating expenses.
            </p>
          </div>
          <div className="flex gap-2">
            <div><Label>From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div><Label>To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4"><div className="text-xs text-muted-foreground">Revenue</div><div className="text-2xl font-semibold">{money(totals.revenue)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Cost of goods</div><div className="text-2xl font-semibold">{money(totals.cogs)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Gross profit</div><div className="text-2xl font-semibold">{money(totals.gross)}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted-foreground">Net after expenses</div><div className="text-2xl font-semibold">{money(totals.net)}</div></Card>
        </div>
        <p className="text-xs text-muted-foreground">Tax collected in this window: {money(totals.tax)}. Cost uses each product's current cost price.</p>

        {canWrite && (
          <Card className="p-4 grid gap-3 sm:grid-cols-5 sm:items-end">
            <div>
              <Label>Category</Label>
              <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><Label>Amount</Label><Input value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div>
              <Label>Branch</Label>
              <select className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="">Company-wide</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div><Label>Note</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <Button onClick={() => add.mutate()} disabled={add.isPending}>Add expense</Button>
          </Card>
        )}

        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 font-medium">Note</th>
                <th className="px-4 py-2 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {totals.expenses.map((e) => (
                <tr key={e.id} className="border-t border-border">
                  <td className="px-4 py-2">{e.occurred_on}</td>
                  <td className="px-4 py-2">{e.category}</td>
                  <td className="px-4 py-2 text-muted-foreground">{e.note || "—"}</td>
                  <td className="px-4 py-2 text-right">{money(Number(e.amount))}</td>
                </tr>
              ))}
              {totals.expenses.length === 0 && (
                <tr><td className="px-4 py-6 text-muted-foreground" colSpan={4}>No expenses in this range. Apply the new database migration if saving fails.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
