import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Logo } from "@/components/logo";
import {
  LayoutDashboard,
  Building2,
  Users,
  Megaphone,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  Store,
  Boxes,
  Warehouse,
  UserPlus,
  BarChart3,
  Calculator,
  Sparkles,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

export function AdminShell({ items, children }: { items: NavItem[]; children?: ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-sidebar-border">
          <Logo className="text-sidebar-foreground" />
          <button
            className="lg:hidden text-sidebar-foreground"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {items.map((it) => {
            const active =
              it.to === "/app" || it.to === "/admin"
                ? pathname === it.to || pathname === it.to + "/"
                : pathname === it.to || pathname.startsWith(it.to + "/");
            return (
              <Link
                key={it.to}
                to={it.to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                {it.icon}
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto absolute bottom-0 left-0 right-0 border-t border-sidebar-border p-3">
          <div className="mb-2 px-2 text-xs text-sidebar-foreground/60 truncate">
            {profile?.email}
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/80 backdrop-blur px-4 lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
            <span className="truncate max-w-[200px]">{profile?.full_name ?? profile?.email}</span>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8">
          {children ?? <Outlet />}
        </main>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export const superAdminNav: NavItem[] = [
  { to: "/admin", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: "/admin/companies", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
  { to: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
  { to: "/admin/announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" /> },
  { to: "/admin/audit", label: "Audit Logs", icon: <ScrollText className="h-4 w-4" /> },
  { to: "/admin/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];

export const companyNav: NavItem[] = [
  { to: "/app", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: "/app/pos", label: "Point of Sale", icon: <Store className="h-4 w-4" /> },
  { to: "/app/products", label: "Products", icon: <Boxes className="h-4 w-4" /> },
  { to: "/app/inventory", label: "Inventory", icon: <Warehouse className="h-4 w-4" /> },
  { to: "/app/customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
  { to: "/app/staff", label: "Staff", icon: <UserPlus className="h-4 w-4" /> },
  { to: "/app/branches", label: "Branches", icon: <Building2 className="h-4 w-4" /> },
  { to: "/app/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> },
  { to: "/app/accounting", label: "Accounting", icon: <Calculator className="h-4 w-4" /> },
  { to: "/app/ai", label: "Operations AI", icon: <Sparkles className="h-4 w-4" /> },
  { to: "/app/company", label: "Company Profile", icon: <Settings className="h-4 w-4" /> },
];
