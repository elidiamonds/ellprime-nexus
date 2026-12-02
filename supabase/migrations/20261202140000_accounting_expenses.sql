CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  category text NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  occurred_on date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS expenses_company_date_idx ON public.expenses(company_id, occurred_on DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS expenses_select ON public.expenses;
CREATE POLICY expenses_select ON public.expenses
  FOR SELECT TO authenticated
  USING (company_id = get_user_company(auth.uid()) OR is_super_admin(auth.uid()));

DROP POLICY IF EXISTS expenses_write ON public.expenses;
CREATE POLICY expenses_write ON public.expenses
  FOR ALL TO authenticated
  USING (
    company_id = get_user_company(auth.uid())
    AND (can_manage_company_data(auth.uid()) OR has_role(auth.uid(), 'accountant'))
  )
  WITH CHECK (
    company_id = get_user_company(auth.uid())
    AND (can_manage_company_data(auth.uid()) OR has_role(auth.uid(), 'accountant'))
  );
