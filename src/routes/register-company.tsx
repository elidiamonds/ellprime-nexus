import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/register-company")({
  component: RegisterCompany,
});

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

function RegisterCompany() {
  const { session, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    fullName: "",
    email: "",
    password: "",
    phone: "",
    currency: "USD",
  });

  useEffect(() => {
    if (!loading && session) {
      // If already signed in without a company, they can still submit — but skip signup step
      setForm((f) => ({ ...f, email: session.user.email ?? f.email }));
    }
  }, [loading, session]);

  const set = <K extends keyof typeof form>(k: K, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      let userId = session?.user.id;

      if (!userId) {
        const { data, error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: form.fullName },
          },
        });
        if (error) throw error;
        userId = data.user?.id;
        if (!data.session) {
          toast.success("Check your email to confirm, then sign in to finish setup.");
          navigate({ to: "/auth" });
          return;
        }
      }

      if (!userId) throw new Error("Could not create account");

      // create company
      const slug = `${slugify(form.companyName)}-${Math.random().toString(36).slice(2, 6)}`;
      const { data: company, error: cErr } = await supabase
        .from("companies")
        .insert({
          name: form.companyName,
          slug,
          email: form.email,
          phone: form.phone,
          currency: form.currency,
        })
        .select()
        .single();
      if (cErr) throw cErr;

      // attach profile
      const { error: pErr } = await supabase
        .from("profiles")
        .update({ company_id: company.id, full_name: form.fullName })
        .eq("id", userId);
      if (pErr) throw pErr;

      // assign company_admin role
      const { error: rErr } = await supabase.from("user_roles").insert({
        user_id: userId,
        role: "company_admin",
        company_id: company.id,
      });
      if (rErr) throw rErr;

      toast.success(`Welcome to Ellprime, ${form.companyName}!`);
      await refresh();
      navigate({ to: "/app", replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-5xl px-4 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Register your company</h1>
          <p className="mt-2 text-muted-foreground">
            Start your 14-day free trial. No credit card required.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-xl border border-border bg-card p-6 lg:p-8 space-y-5 shadow-sm"
        >
          <div>
            <Label htmlFor="companyName">Company name *</Label>
            <Input
              id="companyName"
              required
              value={form.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              placeholder="Acme Retail Ltd."
            />
          </div>

          {!session && (
            <div>
              <Label htmlFor="fullName">Your full name *</Label>
              <Input
                id="fullName"
                required
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="email">Work email *</Label>
              <Input
                id="email"
                type="email"
                required
                disabled={!!session}
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
          </div>

          {!session && (
            <div>
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="currency">Default currency</Label>
            <Input
              id="currency"
              value={form.currency}
              onChange={(e) => set("currency", e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create company workspace
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            By registering you agree to Ellprime's Terms of Service and Privacy Policy.
          </p>
        </form>
      </div>
    </div>
  );
}
