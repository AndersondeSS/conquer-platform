-- Apagar avisos: o aluno oculta só para si; a equipe (personal) pode apagar de vez.
create table if not exists public.push_message_hidden (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  message_id uuid not null references public.push_messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
alter table public.push_message_hidden enable row level security;
drop policy if exists push_hidden_own on public.push_message_hidden;
create policy push_hidden_own on public.push_message_hidden for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists push_msg_staff_delete on public.push_messages;
create policy push_msg_staff_delete on public.push_messages for delete to authenticated
  using (public.is_staff());
