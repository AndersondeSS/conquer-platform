-- Etapa 3: modelos de treino, programas de varias semanas, superserie
-- So acrescenta colunas; nada existente e apagado ou renomeado.

-- Modelo = ficha sem aluno (student_id passa a aceitar vazio, apenas quando is_template)
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS is_template BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS weeks INTEGER NOT NULL DEFAULT 1;
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS progression_type TEXT NOT NULL DEFAULT 'none';
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS progression_step NUMERIC(5,1) NOT NULL DEFAULT 0;
ALTER TABLE workout_plans ALTER COLUMN student_id DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_plans_student_or_template') THEN
    ALTER TABLE workout_plans ADD CONSTRAINT workout_plans_student_or_template CHECK (is_template OR student_id IS NOT NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_plans_weeks_range') THEN
    ALTER TABLE workout_plans ADD CONSTRAINT workout_plans_weeks_range CHECK (weeks BETWEEN 1 AND 52);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workout_plans_progression_type_chk') THEN
    ALTER TABLE workout_plans ADD CONSTRAINT workout_plans_progression_type_chk CHECK (progression_type IN ('none', 'load', 'reps'));
  END IF;
END $$;

-- Superserie: exercicios com o mesmo numero de grupo no mesmo dia sao feitos em sequencia
ALTER TABLE workout_exercises ADD COLUMN IF NOT EXISTS superset_group TEXT;

CREATE INDEX IF NOT EXISTS idx_workout_plans_template ON workout_plans(is_template) WHERE is_template;
