-- Aluno pede aula pelo app; o professor confirma. Horários de atendimento configuráveis.
-- Acrescenta: status 'requested'/'declined', tabela agenda_config e 3 funções. Não remove nada.
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.appointments'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%status%' loop
    execute format('alter table public.appointments drop constraint %I', c);
  end loop;
  alter table public.appointments add constraint appointments_status_check check (status in ('scheduled','confirmed','completed','cancelled','no_show','requested','declined'));
end $$;
alter table public.appointments add column if not exists requested_by_student boolean not null default false;

create table if not exists public.agenda_config (
  id int primary key default 1 check (id = 1),
  slot_minutes int not null default 60 check (slot_minutes between 15 and 240),
  min_notice_hours int not null default 2 check (min_notice_hours between 0 and 72),
  hours jsonb not null default '{"0":["09:00","13:00"],"1":["06:00","22:00"],"2":["06:00","22:00"],"3":["06:00","22:00"],"4":["06:00","22:00"],"5":["06:00","22:00"],"6":["08:00","14:00"]}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.agenda_config (id) values (1) on conflict (id) do nothing;
alter table public.agenda_config enable row level security;
drop policy if exists agcfg_read on public.agenda_config;
create policy agcfg_read on public.agenda_config for select to authenticated using (true);
drop policy if exists agcfg_staff_write on public.agenda_config;
create policy agcfg_staff_write on public.agenda_config for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- horários já ocupados (sem mostrar de quem são)
create or replace function public.agenda_busy(p_from timestamptz, p_to timestamptz)
returns table (start_time timestamptz, end_time timestamptz) language sql stable security definer set search_path = public as $$
  select a.start_time, a.end_time from appointments a
  where a.status in ('requested','scheduled','confirmed') and a.start_time < p_to and a.end_time > p_from
    and (public.is_staff() or public.my_student_id() is not null)
$$;

create or replace function public.request_class(p_start timestamptz) returns uuid language plpgsql security definer set search_path = public as $$
declare
  s students%rowtype; cfg agenda_config%rowtype; l timestamp; hrs jsonb; o time; c time; tr uuid; new_id uuid; endt timestamptz;
begin
  select * into s from students where profile_id = auth.uid() limit 1;
  if s.id is null then raise exception 'Seu acesso não está ligado a um aluno.'; end if;
  if s.access_locked then raise exception 'Seu acesso está suspenso. Regularize o financeiro.'; end if;
  select * into cfg from agenda_config where id = 1;
  endt := p_start + make_interval(mins => cfg.slot_minutes);
  if p_start < now() + make_interval(hours => cfg.min_notice_hours) then raise exception 'Escolha um horário com mais antecedência.'; end if;
  if p_start > now() + interval '45 days' then raise exception 'Escolha uma data mais próxima.'; end if;
  l := p_start at time zone 'America/Manaus';
  hrs := cfg.hours -> (extract(dow from l)::int)::text;
  if hrs is null or jsonb_typeof(hrs) <> 'array' then raise exception 'Sem atendimento neste dia.'; end if;
  o := (hrs ->> 0)::time; c := (hrs ->> 1)::time;
  if l::time < o or (l::time + make_interval(mins => cfg.slot_minutes)) > c or (l::time + make_interval(mins => cfg.slot_minutes)) < l::time then raise exception 'Fora do horário de atendimento.'; end if;
  if (extract(epoch from (l::time - o)) / 60)::int % cfg.slot_minutes <> 0 then raise exception 'Horário inválido.'; end if;
  if exists (select 1 from appointments a where a.status in ('requested','scheduled','confirmed') and a.start_time < endt and a.end_time > p_start) then raise exception 'Esse horário acabou de ser ocupado. Escolha outro.'; end if;
  if (select count(*) from appointments a where a.student_id = s.id and a.status = 'requested') >= 3 then raise exception 'Você já tem 3 pedidos aguardando confirmação.'; end if;
  tr := coalesce(s.trainer_id, (select p.id from profiles p where p.organization_id = s.organization_id and p.role in ('owner','admin','trainer') and coalesce(p.is_active, true) order by case p.role when 'trainer' then 1 when 'owner' then 2 else 3 end limit 1));
  if tr is null then raise exception 'Nenhum professor disponível para receber o pedido.'; end if;
  insert into appointments (organization_id, trainer_id, student_id, title, start_time, end_time, status, requested_by_student, mode)
  values (s.organization_id, tr, s.id, 'Aula', p_start, endt, 'requested', true, 'presencial') returning id into new_id;
  return new_id;
end $$;

create or replace function public.cancel_my_class(p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update appointments set status = 'cancelled'
  where id = p_id and student_id = public.my_student_id() and status in ('requested','scheduled','confirmed') and start_time > now() + interval '2 hours';
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.agenda_busy(timestamptz, timestamptz) from public, anon;
revoke all on function public.request_class(timestamptz) from public, anon;
revoke all on function public.cancel_my_class(uuid) from public, anon;
grant execute on function public.agenda_busy(timestamptz, timestamptz) to authenticated;
grant execute on function public.request_class(timestamptz) to authenticated;
grant execute on function public.cancel_my_class(uuid) to authenticated;
