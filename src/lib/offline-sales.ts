import { supabase } from "@/integrations/supabase/client";

export interface QueuedSaleItem {
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  tax_rate: number;
}

export interface QueuedSale {
  client_uuid: string;
  branch_id: string;
  items: QueuedSaleItem[];
  payment_method: string;
  amount_paid: number;
  discount: number;
  customer_id: string | null;
  note: string | null;
  created_at: string;
}

const KEY = "ellprime.pending-sales";
const listeners = new Set<() => void>();

function read(): QueuedSale[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as QueuedSale[];
  } catch {
    return [];
  }
}

function write(sales: QueuedSale[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(sales));
  listeners.forEach((l) => l());
}

export function pendingSales() {
  return read();
}

export function subscribePending(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function queueSale(sale: QueuedSale) {
  write([...read(), sale]);
}

async function pushSale(sale: QueuedSale) {
  const { error } = await supabase.rpc("checkout_sale", {
    _branch_id: sale.branch_id,
    _client_uuid: sale.client_uuid,
    _items: sale.items as unknown as never,
    _payment_method: sale.payment_method,
    _amount_paid: sale.amount_paid,
    _discount: sale.discount,
    _customer_id: sale.customer_id ?? undefined,
    _note: sale.note ?? undefined,
    _created_at: sale.created_at,
  });
  if (error) throw error;
}

/** Sends a sale now; falls back to the offline queue when it can't reach the server. */
export async function submitSale(sale: QueuedSale): Promise<{ synced: boolean }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    queueSale(sale);
    return { synced: false };
  }
  try {
    await pushSale(sale);
    return { synced: true };
  } catch {
    queueSale(sale);
    return { synced: false };
  }
}

let flushing = false;

export async function flushQueue(): Promise<number> {
  if (flushing) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const sale of read()) {
      try {
        await pushSale(sale);
        write(read().filter((s) => s.client_uuid !== sale.client_uuid));
        sent += 1;
      } catch {
        break;
      }
    }
  } finally {
    flushing = false;
  }
  return sent;
}

export function newClientUuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`.padEnd(36, "0");
}

/* Local product cache so the till still works with no connection */
const PRODUCTS_KEY = "ellprime.products-cache";

export function cacheProducts(products: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

export function cachedProducts<T>(): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(PRODUCTS_KEY) ?? "[]") as T[];
  } catch {
    return [];
  }
}
