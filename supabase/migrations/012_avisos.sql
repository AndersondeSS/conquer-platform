-- Histórico de avisos (notificações) enviados pelo personal. O aluno lê em /avisos.
create table if not exists public.push_messages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all','me')),
  sent_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists push_messages_created_idx on public.push_messages (created_at desc);
alter table public.push_messages enable row level security;
drop policy if exists push_msg_read on public.push_messages;
create policy push_msg_read on public.push_messages for select to authenticated
  using (audience = 'all' or sent_by = auth.uid());
drop policy if exists push_msg_staff_insert on public.push_messages;
create policy push_msg_staff_insert on public.push_messages for insert to authenticated
  with check (public.is_staff() and sent_by = auth.uid());
