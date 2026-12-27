ALTER TABLE exercises ADD COLUMN IF NOT EXISTS video_path TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('exercise-videos', 'exercise-videos', true, 52428800, ARRAY['video/mp4','video/webm','video/quicktime'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 52428800, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS ev_read ON storage.objects;
DROP POLICY IF EXISTS ev_staff_ins ON storage.objects;
DROP POLICY IF EXISTS ev_staff_upd ON storage.objects;
DROP POLICY IF EXISTS ev_staff_del ON storage.objects;
CREATE POLICY ev_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'exercise-videos');
CREATE POLICY ev_staff_ins ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'exercise-videos' AND public.is_staff());
CREATE POLICY ev_staff_upd ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'exercise-videos' AND public.is_staff());
CREATE POLICY ev_staff_del ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'exercise-videos' AND public.is_staff());
