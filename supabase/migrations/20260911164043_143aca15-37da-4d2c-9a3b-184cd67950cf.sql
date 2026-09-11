-- BRANCHES
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  address text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;

-- CATEGORIES
CREATE TABLE public.product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_categories TO authenticated;
GRANT ALL ON public.product_categories TO service_role;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;

-- PRODUCTS
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  sku text,
  barcode text,
  unit text NOT NULL DEFAULT 'pcs',
  cost_price numeric NOT NULL DEFAULT 0,
  price numeric NOT NULL DEFAULT 0,
  tax_rate numeric NOT NULL DEFAULT 0,
  reorder_level numeric NOT NULL DEFAULT 0,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_company_idx ON public.products(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- STOCK PER BRANCH
CREATE TABLE public.branch_stock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branch_stock TO authenticated;
GRANT ALL ON public.branch_stock TO service_role;
ALTER TABLE public.branch_stock ENABLE ROW LEVEL SECURITY;

-- STOCK MOVEMENTS
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  actor_id uuid,
  movement_type text NOT NULL,
  quantity numeric NOT NULL,
  note text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- CUSTOMERS
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  email text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- SALES
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  cashier_id uuid,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  client_uuid uuid NOT NULL UNIQUE,
  receipt_number text NOT NULL,
  subtotal numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  tax numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash',
  amount_paid numeric NOT NULL DEFAULT 0,
  change_due numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'completed',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sales_company_created_idx ON public.sales(company_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.sales TO authenticated;
GRANT ALL ON public.sales TO service_role;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  unit_price numeric NOT NULL,
  quantity numeric NOT NULL,
  tax_rate numeric NOT NULL DEFAULT 0,
  line_total numeric NOT NULL
);
CREATE INDEX sale_items_sale_idx ON public.sale_items(sale_id);
GRANT SELECT, INSERT ON public.sale_items TO authenticated;
GRANT ALL ON public.sale_items TO service_role;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

-- STAFF INVITES
CREATE TABLE public.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  email text NOT NULL,
  role public.app_role NOT NULL,
  code text NOT NULL UNIQUE,
  accepted_at timestamptz,
  accepted_by uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_invites TO authenticated;
GRANT ALL ON public.staff_invites TO service_role;
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;

-- helper: can the user manage setup data (admin/manager)
CREATE OR REPLACE FUNCTION public.can_manage_company_data(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('company_admin','branch_manager','supervisor','inventory_officer','store_keeper')
  )
$$;

-- POLICIES (company-scoped)
CREATE POLICY branches_select ON public.branches FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()) OR is_super_admin(auth.uid()));
CREATE POLICY branches_write ON public.branches FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'));

CREATE POLICY categories_select ON public.product_categories FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY categories_write ON public.product_categories FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()));

CREATE POLICY products_select ON public.products FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY products_write ON public.products FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()));

CREATE POLICY stock_select ON public.branch_stock FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY stock_write ON public.branch_stock FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()));

CREATE POLICY movements_select ON public.stock_movements FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY movements_insert ON public.stock_movements FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company(auth.uid()));

CREATE POLICY customers_select ON public.customers FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY customers_write ON public.customers FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()))
  WITH CHECK (company_id = get_user_company(auth.uid()));

CREATE POLICY sales_select ON public.sales FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY sales_insert ON public.sales FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company(auth.uid()));
CREATE POLICY sales_update ON public.sales FOR UPDATE TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND can_manage_company_data(auth.uid()));

CREATE POLICY sale_items_select ON public.sale_items FOR SELECT TO authenticated USING (company_id = get_user_company(auth.uid()));
CREATE POLICY sale_items_insert ON public.sale_items FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company(auth.uid()));

CREATE POLICY invites_admin ON public.staff_invites FOR ALL TO authenticated
  USING (company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'))
  WITH CHECK (company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'));

-- company admin manages roles of their own company members
CREATE POLICY company_admin_manage_company_roles ON public.user_roles FOR ALL TO authenticated
  USING (company_id IS NOT NULL AND company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'))
  WITH CHECK (company_id IS NOT NULL AND company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin') AND role <> 'super_admin');

CREATE POLICY company_admin_update_member_profiles ON public.profiles FOR UPDATE TO authenticated
  USING (company_id IS NOT NULL AND company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'))
  WITH CHECK (company_id IS NOT NULL AND company_id = get_user_company(auth.uid()) AND has_role(auth.uid(),'company_admin'));

CREATE TRIGGER trg_branches_updated BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- CHECKOUT RPC (idempotent by client_uuid)
CREATE OR REPLACE FUNCTION public.checkout_sale(
  _branch_id uuid,
  _client_uuid uuid,
  _items jsonb,
  _payment_method text DEFAULT 'cash',
  _amount_paid numeric DEFAULT 0,
  _discount numeric DEFAULT 0,
  _customer_id uuid DEFAULT NULL,
  _note text DEFAULT NULL,
  _created_at timestamptz DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _company uuid;
  _sale_id uuid;
  _subtotal numeric := 0;
  _tax numeric := 0;
  _total numeric := 0;
  _receipt text;
  it jsonb;
  _price numeric; _qty numeric; _rate numeric; _line numeric;
BEGIN
  SELECT id INTO _sale_id FROM sales WHERE client_uuid = _client_uuid;
  IF _sale_id IS NOT NULL THEN RETURN _sale_id; END IF;

  _company := get_user_company(auth.uid());
  IF _company IS NULL THEN RAISE EXCEPTION 'No company for user'; END IF;
  IF NOT EXISTS (SELECT 1 FROM branches WHERE id = _branch_id AND company_id = _company) THEN
    RAISE EXCEPTION 'Invalid branch';
  END IF;

  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    _price := (it->>'unit_price')::numeric;
    _qty := (it->>'quantity')::numeric;
    _rate := COALESCE((it->>'tax_rate')::numeric, 0);
    _line := _price * _qty;
    _subtotal := _subtotal + _line;
    _tax := _tax + (_line * _rate / 100);
  END LOOP;

  _total := GREATEST(_subtotal - COALESCE(_discount,0) + _tax, 0);
  _receipt := 'R-' || to_char(COALESCE(_created_at, now()), 'YYMMDD') || '-' || upper(substr(replace(_client_uuid::text,'-',''),1,6));

  INSERT INTO sales (company_id, branch_id, cashier_id, customer_id, client_uuid, receipt_number,
                     subtotal, discount, tax, total, payment_method, amount_paid, change_due, note, created_at)
  VALUES (_company, _branch_id, auth.uid(), _customer_id, _client_uuid, _receipt,
          _subtotal, COALESCE(_discount,0), _tax, _total, _payment_method, _amount_paid,
          GREATEST(COALESCE(_amount_paid,0) - _total, 0), _note, COALESCE(_created_at, now()))
  RETURNING id INTO _sale_id;

  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    _price := (it->>'unit_price')::numeric;
    _qty := (it->>'quantity')::numeric;
    _rate := COALESCE((it->>'tax_rate')::numeric, 0);

    INSERT INTO sale_items (sale_id, company_id, product_id, product_name, unit_price, quantity, tax_rate, line_total)
    VALUES (_sale_id, _company, NULLIF(it->>'product_id','')::uuid, it->>'product_name', _price, _qty, _rate, _price * _qty);

    IF NULLIF(it->>'product_id','') IS NOT NULL THEN
      INSERT INTO branch_stock (company_id, branch_id, product_id, quantity)
      VALUES (_company, _branch_id, (it->>'product_id')::uuid, -_qty)
      ON CONFLICT (branch_id, product_id)
      DO UPDATE SET quantity = branch_stock.quantity - _qty, updated_at = now();

      INSERT INTO stock_movements (company_id, branch_id, product_id, actor_id, movement_type, quantity, reference)
      VALUES (_company, _branch_id, (it->>'product_id')::uuid, auth.uid(), 'sale', -_qty, _receipt);
    END IF;
  END LOOP;

  RETURN _sale_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.checkout_sale(uuid,uuid,jsonb,text,numeric,numeric,uuid,text,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_sale(uuid,uuid,jsonb,text,numeric,numeric,uuid,text,timestamptz) TO authenticated;

-- ACCEPT INVITE RPC
CREATE OR REPLACE FUNCTION public.accept_staff_invite(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv record;
BEGIN
  SELECT * INTO inv FROM staff_invites WHERE code = _code AND accepted_at IS NULL AND expires_at > now();
  IF inv IS NULL THEN RAISE EXCEPTION 'Invalid or expired invite code'; END IF;

  UPDATE profiles SET company_id = inv.company_id, branch_id = inv.branch_id WHERE id = auth.uid();
  INSERT INTO user_roles (user_id, role, company_id) VALUES (auth.uid(), inv.role, inv.company_id)
  ON CONFLICT (user_id, role) DO NOTHING;
  UPDATE staff_invites SET accepted_at = now(), accepted_by = auth.uid() WHERE id = inv.id;
  RETURN inv.company_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.accept_staff_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_staff_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_company_data(uuid) TO authenticated;