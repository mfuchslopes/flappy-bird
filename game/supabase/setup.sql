-- FLAPPY BIRD: perfil, preferências e pontuações por usuário.
-- Execute este script no SQL Editor do projeto Supabase.

-- 1. Perfil: uma linha para cada conta criada no Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'dia'
    check (theme in ('dia', 'noite')),
  difficulty text not null default 'medio'
    check (difficulty in ('facil', 'medio', 'dificil')),
  created_at timestamptz not null default now()
);

-- 2. Histórico de partidas: cada registro pertence a um perfil.
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null check (score >= 0 and score <= 100),
  is_new boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. O perfil é criado automaticamente quando uma conta é registrada.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cria perfis para contas que já existiam antes da execução deste script.
insert into public.profiles (id)
select id
from auth.users
on conflict (id) do nothing;

-- 4. Ativa Row Level Security (RLS).
alter table public.profiles enable row level security;
alter table public.scores enable row level security;

-- 5. Permissões SQL: cada conta recebe somente as operações/colunas necessárias.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.scores from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (theme, difficulty) on table public.profiles to authenticated;

grant select on table public.scores to authenticated;
grant insert (user_id, score) on table public.scores to authenticated;
grant update (is_new) on table public.scores to authenticated;

-- 6. Políticas do perfil: cada usuário só acessa/edita a própria linha.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 7. Políticas das pontuações: cada usuário vê e altera apenas o próprio histórico.
drop policy if exists "scores_select_own" on public.scores;
create policy "scores_select_own"
  on public.scores
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "scores_insert_own" on public.scores;
create policy "scores_insert_own"
  on public.scores
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "scores_update_own" on public.scores;
create policy "scores_update_own"
  on public.scores
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 8. Índice para carregar o ranking pessoal em ordem de pontuação.
create index if not exists scores_user_score_created_idx
  on public.scores (user_id, score desc, created_at desc);
