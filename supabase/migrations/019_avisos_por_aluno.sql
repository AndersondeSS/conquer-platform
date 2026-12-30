-- Avisos para alunos selecionados: novo público 'selected' + lista de destinatários (perfis).
-- Só acrescenta: avisos antigos (all/me) continuam iguais.
alter table public.push_messages add column if not exists recipient_ids uuid[];
alter table public.push_messages drop constraint if exists push_messages_audience_check;
alter table public.push_messages add constraint push_messages_audience_check check (audience in ('all','me','selected'));
drop policy if exists push_msg_read on public.push_messages;
create policy push_msg_read on public.push_messages for select to authenticated
  using (
    audience = 'all'
    or sent_by = auth.uid()
    or (audience = 'selected' and auth.uid() = any(recipient_ids))
  );
