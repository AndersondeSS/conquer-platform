-- Execucao de treinos, fotos de progresso e arquivos do aluno
CREATE TABLE IF NOT EXISTS workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  workout_plan_id UUID REFERENCES workout_plans(id) ON DELETE SET NULL,
  day_label TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT,
  items JSONB NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS progress_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  taken_on DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS student_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'diversos',
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ws_student ON workout_sessions(student_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_pp_student ON progress_photos(student_id, taken_on DESC);
CREATE INDEX IF NOT EXISTS idx_sf_student ON student_files(student_id, created_at DESC);

ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ws_staff ON workout_sessions;
CREATE POLICY ws_staff ON workout_sessions FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS ws_own ON workout_sessions;
CREATE POLICY ws_own ON workout_sessions FOR ALL TO authenticated USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());

DROP POLICY IF EXISTS pp_staff ON progress_photos;
CREATE POLICY pp_staff ON progress_photos FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS pp_own ON progress_photos;
CREATE POLICY pp_own ON progress_photos FOR ALL TO authenticated USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());

DROP POLICY IF EXISTS sf_staff ON student_files;
CREATE POLICY sf_staff ON student_files FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS sf_own ON student_files;
CREATE POLICY sf_own ON student_files FOR ALL TO authenticated USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
 ('progress-photos','progress-photos',false,10485760,ARRAY['image/jpeg','image/png','image/webp','image/heic']),
 ('student-files','student-files',false,15728640,NULL)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS pphoto_staff ON storage.objects;
CREATE POLICY pphoto_staff ON storage.objects FOR ALL TO authenticated USING (bucket_id='progress-photos' AND public.is_staff()) WITH CHECK (bucket_id='progress-photos' AND public.is_staff());
DROP POLICY IF EXISTS pphoto_own ON storage.objects;
CREATE POLICY pphoto_own ON storage.objects FOR ALL TO authenticated USING (bucket_id='progress-photos' AND (storage.foldername(name))[1]=public.my_student_id()::text) WITH CHECK (bucket_id='progress-photos' AND (storage.foldername(name))[1]=public.my_student_id()::text);
DROP POLICY IF EXISTS sfile_staff ON storage.objects;
CREATE POLICY sfile_staff ON storage.objects FOR ALL TO authenticated USING (bucket_id='student-files' AND public.is_staff()) WITH CHECK (bucket_id='student-files' AND public.is_staff());
DROP POLICY IF EXISTS sfile_own ON storage.objects;
CREATE POLICY sfile_own ON storage.objects FOR ALL TO authenticated USING (bucket_id='student-files' AND (storage.foldername(name))[1]=public.my_student_id()::text) WITH CHECK (bucket_id='student-files' AND (storage.foldername(name))[1]=public.my_student_id()::text);
