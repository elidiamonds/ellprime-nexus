import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import {
  Store,
  Boxes,
  BarChart3,
  Building2,
  Shield,
  Sparkles,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Logo />
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#platform" className="hover:text-foreground">Platform</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/register-company">
              <Button size="sm">Start free trial</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 lg:px-8 pt-16 lg:pt-24 pb-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Cloud-native · Multi-tenant · AI-powered</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight text-foreground">
            Run every part of your business{" "}
            <span className="text-primary">from one place</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
            Ellprime is the enterprise-grade cloud platform for POS, inventory, multi-branch
            operations, financial reporting and business intelligence — built for companies
            that outgrow spreadsheets.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register-company">
              <Button size="lg" className="gap-2">
                Start free 14-day trial <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline">Sign in to your workspace</Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            No credit card required · Cancel anytime
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 lg:px-8 py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-border bg-card p-6 transition hover:shadow-sm"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-accent text-accent-foreground">
                {f.icon}
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform strip */}
      <section id="platform" className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 lg:px-8 py-16 grid gap-10 md:grid-cols-2 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-medium">
              <Shield className="h-3.5 w-3.5" /> Enterprise-grade security
            </div>
            <h2 className="mt-4 text-3xl md:text-4xl font-semibold tracking-tight">
              Built for thousands of companies. Isolated by design.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Every company on Ellprime gets its own secure workspace with row-level isolation,
              role-based permissions, encrypted storage and full audit trails. Scale from one
              branch to hundreds without compromise.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              {[
                "Multi-tenant architecture with data isolation",
                "Role-based access — from cashier to accountant to auditor",
                "PWA install on desktop, tablet, Android and iOS",
                "Automatic daily backups and one-click restore",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="grid grid-cols-2 gap-4">
              {STATS.map((s) => (
                <div key={s.label} className="rounded-lg bg-muted/50 p-4">
                  <div className="text-2xl font-semibold text-foreground">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="pricing" className="mx-auto max-w-4xl px-4 lg:px-8 py-20 text-center">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
          Get your company online in minutes
        </h2>
        <p className="mt-4 text-muted-foreground">
          Register your business now and start running sales, inventory and reports today.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/register-company">
            <Button size="lg" className="gap-2">
              Create company workspace <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <Logo />
          <p>© {new Date().getFullYear()} Ellprime IT Services. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  {
    icon: <Store className="h-5 w-5" />,
    title: "Modern Point of Sale",
    desc: "Fast, touchscreen-ready POS with barcode, QR, held sales, split payments and thermal receipt printing.",
  },
  {
    icon: <Boxes className="h-5 w-5" />,
    title: "Smart Inventory",
    desc: "Track stock across branches with variants, batches, expiry dates, low-stock alerts and transfer flows.",
  },
  {
    icon: <Building2 className="h-5 w-5" />,
    title: "Multi-branch operations",
    desc: "Manage unlimited branches, staff and stock movements from a single admin dashboard.",
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: "Financial reporting",
    desc: "Daily, monthly and yearly reports on sales, profit, refunds and taxes — export as PDF, Excel or CSV.",
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: "Audit & compliance",
    desc: "Monthly audit reports, user activity trails, price-change history and cash reconciliation.",
  },
  {
    icon: <Sparkles className="h-5 w-5" />,
    title: "AI-powered insights",
    desc: "Sales forecasting, demand prediction, anomaly detection and an AI business assistant.",
  },
];

const STATS = [
  { value: "99.9%", label: "Uptime SLA" },
  { value: "∞", label: "Branches per company" },
  { value: "24/7", label: "Cloud sync" },
  { value: "SOC-ready", label: "Security posture" },
];
// 1782904010
