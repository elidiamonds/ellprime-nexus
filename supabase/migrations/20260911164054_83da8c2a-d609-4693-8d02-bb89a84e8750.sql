REVOKE EXECUTE ON FUNCTION public.can_manage_company_data(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_manage_company_data(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_manage_company_data(uuid) TO authenticated;