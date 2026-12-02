import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useCategories, useCurrency, useProducts, type Product } from "@/lib/company-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/products/")({
  head: () => ({
    meta: [
      { title: "Products | Ellprime IT Services" },
      { name: "description", content: "Catalog of products sold across your branches." },
    ],
  }),
  component: ProductsPage,
});

const empty = {
  name: "", sku: "", barcode: "", unit: "pcs", price: "0", cost_price: "0",
  tax_rate: "0", reorder_level: "0", category_id: "",
};

function ProductsPage() {
  const { company, roles } = useAuth();
  const money = useCurrency();
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(empty);
  const [catName, setCatName] = useState("");
  const canManage = roles.some((r) =>
    ["company_admin", "inventory_officer", "store_keeper", "branch_manager"].includes(r),
  );

  const save = useMutation({
    mutationFn: async () => {
      if (!company) throw new Error("No company");
      if (!form.name.trim()) throw new Error("Product name is required");
      const payload = {
        company_id: company.id,
        name: form.name.trim(),
        sku: form.sku.trim() || null,
        barcode: form.barcode.trim() || null,
        unit: form.unit.trim() || "pcs",
        price: Number(form.price) || 0,
        cost_price: Number(form.cost_price) || 0,
        tax_rate: Number(form.tax_rate) || 0,
        reorder_level: Number(form.reorder_level) || 0,
        category_id: form.category_id || null,
      };
      if (editing) {
        const { error } = await supabase.from("products").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Product updated" : "Product created");
      setOpen(false);
      setEditing(null);
      setForm(empty);
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addCategory = useMutation({
    mutationFn: async () => {
      if (!company) throw new Error("No company");
      if (!catName.trim()) throw new Error("Category name is required");
      const { error } = await supabase.from("product_categories").insert({
        company_id: company.id,
        name: catName.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCatName("");
      toast.success("Category added");
      qc.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: async (p: Product) => {
      const { error } = await supabase.from("products").update({ is_active: !p.is_active }).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
            <p className="text-sm text-muted-foreground mt-1">What you sell, priced once and stocked per branch.</p>
          </div>
          {canManage && (
            <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setEditing(null); setForm(empty); } }}>
              <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New product</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>{editing ? "Edit product" : "New product"}</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="SKU" value={form.sku} onChange={(v) => setForm({ ...form, sku: v })} />
                    <Field label="Barcode" value={form.barcode} onChange={(v) => setForm({ ...form, barcode: v })} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Selling price" value={form.price} onChange={(v) => setForm({ ...form, price: v })} />
                    <Field label="Cost price" value={form.cost_price} onChange={(v) => setForm({ ...form, cost_price: v })} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Unit" value={form.unit} onChange={(v) => setForm({ ...form, unit: v })} />
                    <Field label="Tax %" value={form.tax_rate} onChange={(v) => setForm({ ...form, tax_rate: v })} />
                    <Field label="Reorder" value={form.reorder_level} onChange={(v) => setForm({ ...form, reorder_level: v })} />
                  </div>
                  <div>
                    <Label>Category</Label>
                    <select
                      className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                      value={form.category_id}
                      onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    >
                      <option value="">None</option>
                      {categories.map((c: { id: string; name: string }) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={() => save.mutate()} disabled={save.isPending}>
                    {save.isPending ? "Saving…" : "Save product"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {canManage && (
          <Card className="p-4 flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="flex-1">
              <Label htmlFor="cat">New category</Label>
              <Input id="cat" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Beverages" />
            </div>
            <Button variant="outline" onClick={() => addCategory.mutate()} disabled={addCategory.isPending}>Add category</Button>
          </Card>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : products.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-medium">No products yet</p>
            <p className="text-sm text-muted-foreground">Add the first item in your catalog.</p>
          </Card>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">SKU</th>
                  <th className="px-4 py-2 font-medium">Price</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  {canManage && <th className="px-4 py-2" />}
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-2">{p.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{p.sku || "—"}</td>
                    <td className="px-4 py-2">{money(Number(p.price))}</td>
                    <td className="px-4 py-2">
                      <Badge variant={p.is_active ? "secondary" : "outline"}>{p.is_active ? "Active" : "Inactive"}</Badge>
                    </td>
                    {canManage && (
                      <td className="px-4 py-2 text-right space-x-2">
                        <Button size="sm" variant="outline" onClick={() => {
                          setEditing(p);
                          setForm({
                            name: p.name, sku: p.sku ?? "", barcode: p.barcode ?? "", unit: p.unit,
                            price: String(p.price), cost_price: String(p.cost_price),
                            tax_rate: String(p.tax_rate), reorder_level: String(p.reorder_level),
                            category_id: p.category_id ?? "",
                          });
                          setOpen(true);
                        }}>Edit</Button>
                        <Button size="sm" variant="ghost" onClick={() => toggle.mutate(p)}>
                          {p.is_active ? "Disable" : "Enable"}
                        </Button>
                      </td>
                    )}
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

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
