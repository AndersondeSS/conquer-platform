-- Depoimentos e avaliações (estrelas) do site. O público só vê os aprovados; quem avalia entra por /api/avaliacoes (nunca direto na tabela).
create table if not exists public.site_reviews (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 10 and 600),
  source text not null default 'visitante' check (source in ('aluno','visitante')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists site_reviews_status_idx on public.site_reviews (status, created_at desc);
alter table public.site_reviews enable row level security;
drop policy if exists site_reviews_public_read on public.site_reviews;
create policy site_reviews_public_read on public.site_reviews for select to anon, authenticated using (status = 'approved');
drop policy if exists site_reviews_staff_all on public.site_reviews;
create policy site_reviews_staff_all on public.site_reviews for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Limite de envios por dia (guarda só um código irreversível do IP). Sem políticas: só o servidor acessa.
create table if not exists public.site_review_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists site_review_limits_idx on public.site_review_limits (ip_hash, created_at desc);
alter table public.site_review_limits enable row level security;
