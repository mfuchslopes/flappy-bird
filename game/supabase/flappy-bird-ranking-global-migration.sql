-- FLAPPY BIRD: habilitar a leitura do ranking global.
-- Execute este script uma única vez no SQL Editor do Supabase.
-- A inserção e a alteração de pontuações continuam restritas ao próprio usuário.

drop policy if exists "scores_select_own" on public.scores;
drop policy if exists "scores_select_all_authenticated" on public.scores;

create policy "scores_select_all_authenticated"
  on public.scores
  for select
  to authenticated
  using (true);

grant select on table public.scores to authenticated;

create index if not exists scores_global_ranking_idx
  on public.scores (score desc, created_at asc, id asc);
