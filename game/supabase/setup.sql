-- FLAPPY BIRD: perfis, recordes individuais e ranking público.
-- Execute no SQL Editor do Supabase. O script também atualiza instalações anteriores.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'dia' check (theme in ('dia', 'noite')),
  difficulty text not null default 'medio' check (difficulty in ('facil', 'medio', 'dificil')),
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists display_name text not null default 'Jogador';

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null check (score >= 0 and score <= 100),
  is_new boolean not null default true,
  created_at timestamptz not null default now()
);

-- Migra o histórico anterior para um único recorde por jogador.
with ranked_scores as (
  select id,
         row_number() over (
           partition by user_id
           order by score desc, created_at asc, id asc
         ) as position
  from public.scores
)
delete from public.scores
where id in (select id from ranked_scores where position > 1);

create unique index if not exists scores_one_record_per_user_idx
  on public.scores (user_id);

create index if not exists scores_global_ranking_idx
  on public.scores (score desc, created_at asc, user_id asc);

-- Cria automaticamente o perfil e registra o nome escolhido no cadastro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Jogador')
  )
  on conflict (id) do update
    set display_name = excluded.display_name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Completa perfis de contas que já existiam antes da instalação.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

update public.profiles as p
set display_name = coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), p.display_name)
from auth.users as u
where p.id = u.id and p.display_name = 'Jogador';

-- RLS e privilégios mínimos.
alter table public.profiles enable row level security;
alter table public.scores enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.scores from anon, authenticated;
grant select (id, display_name) on table public.profiles to anon;
grant select (id, display_name, theme, difficulty, created_at) on table public.profiles to authenticated;
grant update (theme, difficulty) on table public.profiles to authenticated;
grant select on table public.scores to authenticated;
-- As pontuações são gravadas exclusivamente pela função RPC save_score.

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "scores_select_own" on public.scores;
drop policy if exists "scores_select_all_authenticated" on public.scores;
create policy "scores_select_own"
  on public.scores for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "scores_insert_own" on public.scores;
create policy "scores_insert_own"
  on public.scores for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "scores_update_own" on public.scores;
create policy "scores_update_own"
  on public.scores for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- RPC atômica: pontuações inferiores nunca substituem o recorde existente.
create or replace function public.save_score(p_score integer)
returns public.scores
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_record public.scores;
begin
  if auth.uid() is null then
    raise exception 'Autenticação obrigatória para registrar pontuação';
  end if;

  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'Pontuação fora do intervalo permitido';
  end if;

  insert into public.scores as current_score (user_id, score, is_new)
  values (auth.uid(), p_score, true)
  on conflict (user_id) do update
    set score = excluded.score,
        is_new = true,
        created_at = now()
    where excluded.score > current_score.score;

  select * into saved_record
  from public.scores
  where user_id = auth.uid();

  return saved_record;
end;
$$;

revoke all on function public.save_score(integer) from public, anon;
grant execute on function public.save_score(integer) to authenticated;

-- View pública: expõe somente nome de exibição, recorde e data, nunca o e-mail.
create or replace view public.leaderboard as
select
  s.user_id,
  p.display_name,
  s.score,
  s.created_at
from public.scores as s
join public.profiles as p on p.id = s.user_id;

grant select on public.leaderboard to anon, authenticated;
