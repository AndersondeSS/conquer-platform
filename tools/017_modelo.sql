-- 017 — Biblioteca visual: mídias dos exercícios (provisórias CC0 + futuras mídias próprias).
-- Apenas acrescenta: tabela nova, bucket novo e linhas novas. Pode ser executada mais de uma vez.
-- Execute DEPOIS da 016.

CREATE TABLE IF NOT EXISTS public.exercise_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  organization_id uuid,
  media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image','gif','video')),
  role text NOT NULL DEFAULT 'primary' CHECK (role IN ('primary','start','end','demonstration','equipment')),
  media_url text,
  storage_path text,
  source_name text NOT NULL DEFAULT 'CONQUER',
  source_url text,
  source_ref text NOT NULL DEFAULT '',
  author text,
  license_name text,
  license_url text,
  attribution_text text,
  commercial_use_allowed boolean NOT NULL DEFAULT true,
  modification_allowed boolean NOT NULL DEFAULT true,
  imported_at timestamptz NOT NULL DEFAULT now(),
  review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected')),
  is_primary boolean NOT NULL DEFAULT false,
  is_temporary boolean NOT NULL DEFAULT false,
  sha256 text,
  width integer,
  height integer,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exercise_media_has_file CHECK (media_url IS NOT NULL OR storage_path IS NOT NULL),
  CONSTRAINT exercise_media_unique_source UNIQUE (exercise_id, source_name, source_ref)
);
CREATE INDEX IF NOT EXISTS exercise_media_exercise_idx ON public.exercise_media (exercise_id);
CREATE INDEX IF NOT EXISTS exercise_media_status_idx ON public.exercise_media (review_status);

ALTER TABLE public.exercise_media ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS exm_read ON public.exercise_media;
DROP POLICY IF EXISTS exm_staff_ins ON public.exercise_media;
DROP POLICY IF EXISTS exm_staff_upd ON public.exercise_media;
DROP POLICY IF EXISTS exm_staff_del ON public.exercise_media;
-- aluno só enxerga mídias aprovadas; a equipe enxerga todas
CREATE POLICY exm_read ON public.exercise_media FOR SELECT TO authenticated USING (review_status = 'approved' OR public.is_staff());
CREATE POLICY exm_staff_ins ON public.exercise_media FOR INSERT TO authenticated WITH CHECK (public.is_staff());
CREATE POLICY exm_staff_upd ON public.exercise_media FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY exm_staff_del ON public.exercise_media FOR DELETE TO authenticated USING (public.is_staff());

-- Storage para as fotos/GIFs próprios da CONQUER
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('exercise-images', 'exercise-images', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 10485760, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS ei_read ON storage.objects;
DROP POLICY IF EXISTS ei_staff_ins ON storage.objects;
DROP POLICY IF EXISTS ei_staff_upd ON storage.objects;
DROP POLICY IF EXISTS ei_staff_del ON storage.objects;
CREATE POLICY ei_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'exercise-images');
CREATE POLICY ei_staff_ins ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'exercise-images' AND public.is_staff());
CREATE POLICY ei_staff_upd ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'exercise-images' AND public.is_staff());
CREATE POLICY ei_staff_del ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'exercise-images' AND public.is_staff());

-- Ilustrações provisórias CC0 (Open Exercise Illustrations). Entram como PENDENTES: o aluno só vê após aprovação.
-- Casamento só por exercícios inequívocos (inclui os cadastrados por você com o mesmo nome) (nome + equipamento + movimento). Nada é sobrescrito.
INSERT INTO public.exercise_media
  (exercise_id, organization_id, media_type, role, media_url, source_name, source_url, source_ref, author,
   license_name, license_url, attribution_text, commercial_use_allowed, modification_allowed,
   review_status, is_primary, is_temporary, sha256, width, height, sort_order)
SELECT e.id, e.organization_id, 'image', v.role, v.url, 'Open Exercise Illustrations',
       'https://github.com/hitmanrepo/open-exercise-illustrations', v.ref, 'hitmanrepo',
       'CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/',
       'Domínio público (CC0). Ilustração gerada por IA, provisória, pendente de revisão profissional.',
       true, true, 'pending', v.is_primary, true, v.sha, v.w, v.h, v.ord
FROM (VALUES
/*VALORES*/
) AS v(ename, role, is_primary, ord, url, sha, w, h, ref)
JOIN public.exercises e ON lower(e.name) = lower(v.ename)
ON CONFLICT (exercise_id, source_name, source_ref) DO NOTHING;
