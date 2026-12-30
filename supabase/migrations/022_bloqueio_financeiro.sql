-- Bloqueio de acesso por pendência: o aluno bloqueado só consegue ver o Financeiro (faturas/Pix).
-- Só acrescenta colunas, uma função e políticas RESTRITIVAS (somam-se às existentes; não removem nada).
alter table public.students add column if not exists access_locked boolean not null default false;
alter table public.students add column if not exists access_lock_reason text;
alter table public.students add column if not exists access_locked_at timestamptz;

create or replace function public.i_am_locked() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from students s where s.profile_id = auth.uid() and s.access_locked)
$$;

do $$
declare t text;
begin
  foreach t in array array['assessments','workout_plans','workout_exercises','appointments','workout_sessions','progress_photos','student_files','nutrition_plans','water_logs','exercises','exercise_media']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists lock_block on public.%I', t);
      execute format('create policy lock_block on public.%I as restrictive for all to authenticated using (not public.i_am_locked()) with check (not public.i_am_locked())', t);
    end if;
  end loop;
end $$;

drop policy if exists lock_block_files on storage.objects;
create policy lock_block_files on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('progress-photos','student-files','assessment-reports') or not public.i_am_locked())
  with check (bucket_id not in ('progress-photos','student-files','assessment-reports') or not public.i_am_locked());
