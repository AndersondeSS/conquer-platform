-- Metas de nutrição e água por aluno (calculadas e revisadas pelo profissional) + registro diário de água.
-- Só acrescenta tabelas; não altera nada existente. Metas, não cardápio (cardápio é atividade de nutricionista).
create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  goal text not null check (goal in ('lose','maintain','gain')),
  activity text not null check (activity in ('sedentary','light','moderate','high','athlete')),
  pace text not null check (pace in ('gentle','moderate','fast')),
  weight_kg numeric(5,1) not null check (weight_kg between 25 and 400),
  height_cm numeric(5,1) not null check (height_cm between 100 and 230),
  age smallint not null check (age between 18 and 100),
  sex text not null check (sex in ('male','female')),
  bmr integer not null,
  bmr_source text not null check (bmr_source in ('inbody','mifflin')),
  tdee integer not null,
  kcal integer not null,
  protein_g integer not null,
  carbs_g integer not null,
  fat_g integer not null,
  water_ml integer not null,
  water_training_ml integer not null,
  weekly_change_kg numeric(4,2),
  nutritionist_name text,
  nutritionist_crn text,
  notes text,
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists nutrition_plans_student_idx on public.nutrition_plans (student_id, created_at desc);
create unique index if not exists nutrition_plans_one_active on public.nutrition_plans (student_id) where active;
alter table public.nutrition_plans enable row level security;
drop policy if exists nutp_staff_all on public.nutrition_plans;
create policy nutp_staff_all on public.nutrition_plans for all to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists nutp_student_read on public.nutrition_plans;
create policy nutp_student_read on public.nutrition_plans for select to authenticated using (student_id = public.my_student_id());

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  log_date date not null,
  ml integer not null default 0 check (ml between 0 and 10000),
  updated_at timestamptz not null default now(),
  unique (student_id, log_date)
);
alter table public.water_logs enable row level security;
drop policy if exists wl_own on public.water_logs;
create policy wl_own on public.water_logs for all to authenticated using (student_id = public.my_student_id()) with check (student_id = public.my_student_id());
drop policy if exists wl_staff_read on public.water_logs;
create policy wl_staff_read on public.water_logs for select to authenticated using (public.is_staff());
