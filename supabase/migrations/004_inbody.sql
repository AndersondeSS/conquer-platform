-- Avaliações InBody: campos extras + laudo anexado
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS inbody JSONB;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS report_path TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('assessment-reports', 'assessment-reports', false, 8388608, ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "reports_staff_all" ON storage.objects;
CREATE POLICY "reports_staff_all" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'assessment-reports' AND public.is_staff())
  WITH CHECK (bucket_id = 'assessment-reports' AND public.is_staff());

DROP POLICY IF EXISTS "reports_student_read" ON storage.objects;
CREATE POLICY "reports_student_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'assessment-reports' AND (storage.foldername(name))[1] = public.my_student_id()::text);
