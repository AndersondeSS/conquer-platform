-- Usuário bloqueado (is_active = false) perde o acesso aos dados também no banco
CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND COALESCE(is_active, true) AND role IN ('owner','admin','trainer','staff'))
$$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND COALESCE(is_active, true) AND role IN ('owner','admin'))
$$;
CREATE OR REPLACE FUNCTION public.my_student_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id FROM students s JOIN profiles p ON p.id = s.profile_id WHERE s.profile_id = auth.uid() AND COALESCE(p.is_active, true) LIMIT 1
$$;
