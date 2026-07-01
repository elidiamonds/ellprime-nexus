import { createFileRoute } from "@tanstack/react-router";
import { AdminShell, companyNav } from "@/components/admin-shell";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/company/")({
  component: CompanyProfilePage,
});

function CompanyProfilePage() {
  const { company, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", address: "", tax_id: "",
    business_registration_number: "", currency: "USD", receipt_footer: "", timezone: "",
  });

  useEffect(() => {
    if (company) {
      setForm({
        name: company.name ?? "",
        email: company.email ?? "",
        phone: company.phone ?? "",
        address: company.address ?? "",
        tax_id: company.tax_id ?? "",
        business_registration_number: company.business_registration_number ?? "",
        currency: company.currency ?? "USD",
        receipt_footer: company.receipt_footer ?? "",
        timezone: company.timezone ?? "",
      });
    }
  }, [company]);

  if (!company) {
    return (
      <AdminShell items={companyNav}>
        <div className="max-w-3xl mx-auto">
          <p className="text-muted-foreground">No company workspace linked to your account.</p>
        </div>
      </AdminShell>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.from("companies").update(form).eq("id", company.id);
      if (error) throw error;
      await refresh();
      toast.success("Company profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell items={companyNav}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">Company profile</h1>
          <p className="text-sm text-muted-foreground mt-1">Details used across receipts, invoices and reports.</p>
        </div>
        <form onSubmit={save} className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div>
            <Label htmlFor="name">Business name</Label>
            <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tax_id">Tax ID / VAT</Label>
              <Input id="tax_id" value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="brn">Business reg. number</Label>
              <Input id="brn" value={form.business_registration_number}
                onChange={(e) => setForm({ ...form, business_registration_number: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" maxLength={3} value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </div>
            <div>
              <Label htmlFor="timezone">Time zone</Label>
              <Input id="timezone" placeholder="e.g. Africa/Lagos" value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="footer">Receipt footer</Label>
            <Textarea id="footer" rows={2} value={form.receipt_footer}
              onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })}
              placeholder="Thank you for shopping with us!" />
          </div>
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </form>
      </div>
    </AdminShell>
  );
}
