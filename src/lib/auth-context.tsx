import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export type AppRole =
  | "super_admin"
  | "company_admin"
  | "branch_manager"
  | "cashier"
  | "sales_staff"
  | "inventory_officer"
  | "accountant"
  | "auditor"
  | "store_keeper"
  | "supervisor";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  company_id: string | null;
  avatar_url: string | null;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  tax_id: string | null;
  registration_number: string | null;
  currency: string;
  receipt_footer: string | null;
  timezone: string;
  logo_url: string | null;
  subscription_status: string;
  subscription_plan: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  company: Company | null;
  roles: AppRole[];
  loading: boolean;
  isSuperAdmin: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUserData = async (uid: string) => {
    const [p, r] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, full_name, company_id, avatar_url")
        .eq("id", uid)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
    ]);
    const prof = (p.data as Profile | null) ?? null;
    setProfile(prof);
    setRoles(((r.data ?? []) as { role: AppRole }[]).map((x) => x.role));
    if (prof?.company_id) {
      const { data: c } = await supabase
        .from("companies")
        .select(
          "id, name, slug, email, phone, address, tax_id, registration_number, currency, receipt_footer, timezone, logo_url, subscription_status, subscription_plan",
        )
        .eq("id", prof.company_id)
        .maybeSingle();
      setCompany((c as Company | null) ?? null);
    } else {
      setCompany(null);
    }
  };

  const refresh = async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    if (data.session?.user) {
      await loadUserData(data.session.user.id);
    } else {
      setProfile(null);
      setCompany(null);
      setRoles([]);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await refresh();
      if (mounted) setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setSession(s);
      if (s?.user) {
        // defer so RLS-authenticated calls use the new token
        setTimeout(() => loadUserData(s.user.id), 0);
      } else {
        setProfile(null);
        setRoles([]);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setRoles([]);
    setSession(null);
  };

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    profile,
    company,
    roles,
    loading,
    isSuperAdmin: roles.includes("super_admin"),
    refresh,
    signOut,
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
