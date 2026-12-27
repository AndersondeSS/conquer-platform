-- Configuracoes reais do site (contato, tema, recursos, enquadramento de fotos) e foto do aluno
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ss_public_read ON site_settings;
CREATE POLICY ss_public_read ON site_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS ss_admin_write ON site_settings;
CREATE POLICY ss_admin_write ON site_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE students ADD COLUMN IF NOT EXISTS avatar_path TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars','avatars',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS avatar_staff ON storage.objects;
CREATE POLICY avatar_staff ON storage.objects FOR ALL TO authenticated USING (bucket_id='avatars' AND public.is_staff()) WITH CHECK (bucket_id='avatars' AND public.is_staff());
DROP POLICY IF EXISTS avatar_own ON storage.objects;
CREATE POLICY avatar_own ON storage.objects FOR ALL TO authenticated USING (bucket_id='avatars' AND (storage.foldername(name))[1]=public.my_student_id()::text) WITH CHECK (bucket_id='avatars' AND (storage.foldername(name))[1]=public.my_student_id()::text);

-- foto do aluno: funcao restrita (aluno so altera a propria foto; equipe altera de qualquer aluno)
DROP POLICY IF EXISTS students_update_avatar ON students;
CREATE OR REPLACE FUNCTION public.set_student_avatar(p_student UUID, p_path TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_staff() OR p_student = public.my_student_id()) THEN RAISE EXCEPTION 'sem permissao'; END IF;
  UPDATE students SET avatar_path = p_path WHERE id = p_student;
END; $$;
REVOKE ALL ON FUNCTION public.set_student_avatar(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_student_avatar(UUID, TEXT) TO authenticated;
