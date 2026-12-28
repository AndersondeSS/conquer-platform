-- 018: (1) impede que usuário comum altere a própria permissão/organização/bloqueio; (2) índices nas chaves estrangeiras.
-- Aditiva e reversível (DROP TRIGGER / DROP INDEX). Não altera dados.

CREATE OR REPLACE FUNCTION public.protege_perfil() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Sem sessão de usuário (service role das rotas do servidor, SQL Editor) -> permitido.
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  -- Administrador/proprietário pode alterar tudo.
  IF public.is_admin() THEN RETURN NEW; END IF;
  -- Demais usuários: não podem mudar permissão, organização nem bloqueio.
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.organization_id IS DISTINCT FROM OLD.organization_id
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Sem permissão para alterar perfil de acesso' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protege_perfil ON public.profiles;
CREATE TRIGGER trg_protege_perfil BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protege_perfil();

CREATE INDEX IF NOT EXISTS idx_appointments_org ON public.appointments(organization_id);
CREATE INDEX IF NOT EXISTS idx_appointments_student ON public.appointments(student_id);
CREATE INDEX IF NOT EXISTS idx_assessments_trainer ON public.assessments(trainer_id);
CREATE INDEX IF NOT EXISTS idx_exercises_org ON public.exercises(organization_id);
CREATE INDEX IF NOT EXISTS idx_payments_plan ON public.payments(plan_id);
CREATE INDEX IF NOT EXISTS idx_plans_org ON public.plans(organization_id);
CREATE INDEX IF NOT EXISTS idx_push_hidden_message ON public.push_message_hidden(message_id);
CREATE INDEX IF NOT EXISTS idx_push_messages_sent_by ON public.push_messages(sent_by);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_student_files_uploaded_by ON public.student_files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_students_plan ON public.students(plan_id);
CREATE INDEX IF NOT EXISTS idx_students_profile ON public.students(profile_id);
CREATE INDEX IF NOT EXISTS idx_wiki_org ON public.wiki_articles(organization_id);
CREATE INDEX IF NOT EXISTS idx_wiki_author ON public.wiki_articles(author_id);
CREATE INDEX IF NOT EXISTS idx_wex_plan ON public.workout_exercises(workout_plan_id);
CREATE INDEX IF NOT EXISTS idx_wex_exercise ON public.workout_exercises(exercise_id);
CREATE INDEX IF NOT EXISTS idx_wplans_trainer ON public.workout_plans(trainer_id);
CREATE INDEX IF NOT EXISTS idx_wsessions_plan ON public.workout_sessions(workout_plan_id);
