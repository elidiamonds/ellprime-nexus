import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export interface Branch {
  id: string;
  company_id: string;
  name: string;
  code: string | null;
  address: string | null;
  phone: string | null;
  is_active: boolean;
}

export interface Product {
  id: string;
  company_id: string;
  category_id: string | null;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  cost_price: number;
  price: number;
  tax_rate: number;
  reorder_level: number;
  is_active: boolean;
}

export function useCurrency() {
  const { company } = useAuth();
  const code = company?.currency ?? "USD";
  return (value: number) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: code,
        maximumFractionDigits: 2,
      }).format(value ?? 0);
    } catch {
      return `${code} ${(value ?? 0).toFixed(2)}`;
    }
  };
}

export function useBranches() {
  const { company } = useAuth();
  return useQuery({
    queryKey: ["branches", company?.id],
    enabled: !!company?.id,
    queryFn: async (): Promise<Branch[]> => {
      const { data, error } = await supabase
        .from("branches")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Branch[];
    },
  });
}

export function useProducts() {
  const { company } = useAuth();
  return useQuery({
    queryKey: ["products", company?.id],
    enabled: !!company?.id,
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Product[];
    },
  });
}

export function useCategories() {
  const { company } = useAuth();
  return useQuery({
    queryKey: ["categories", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_categories")
        .select("*")
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useStock(branchId?: string | null) {
  const { company } = useAuth();
  return useQuery({
    queryKey: ["branch_stock", company?.id, branchId ?? "all"],
    enabled: !!company?.id,
    queryFn: async () => {
      let q = supabase.from("branch_stock").select("*");
      if (branchId) q = q.eq("branch_id", branchId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as { product_id: string; branch_id: string; quantity: number }[];
    },
  });
}

export function useRolesOf(userIds: string[]) {
  return useQuery({
    queryKey: ["member_roles", userIds.join(",")],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", userIds);
      if (error) throw error;
      return (data ?? []) as { user_id: string; role: string }[];
    },
  });
}

export const ROLE_OPTIONS = [
  "company_admin",
  "branch_manager",
  "supervisor",
  "cashier",
  "sales_staff",
  "inventory_officer",
  "store_keeper",
  "accountant",
  "auditor",
] as const;

export function roleLabel(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
