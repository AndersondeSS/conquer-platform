INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('site-videos', 'site-videos', true, 52428800, ARRAY['video/mp4','video/webm','video/quicktime'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 52428800, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS sv_read ON storage.objects;
DROP POLICY IF EXISTS sv_admin_ins ON storage.objects;
DROP POLICY IF EXISTS sv_admin_upd ON storage.objects;
DROP POLICY IF EXISTS sv_admin_del ON storage.objects;
CREATE POLICY sv_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'site-videos');
CREATE POLICY sv_admin_ins ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'site-videos' AND public.is_admin());
CREATE POLICY sv_admin_upd ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'site-videos' AND public.is_admin());
CREATE POLICY sv_admin_del ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'site-videos' AND public.is_admin());
