-- Histórico de versões dos posts/verbetes + preferências de avisos
create table if not exists public.posts_versoes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  titulo text, blocos jsonb, autor_id uuid,
  criado timestamptz not null default now()
);
create index if not exists posts_versoes_post on public.posts_versoes(post_id, criado desc);
alter table public.posts_versoes enable row level security;
drop policy if exists "versoes: ver" on public.posts_versoes;
create policy "versoes: ver" on public.posts_versoes for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
grant select on public.posts_versoes to authenticated;

create or replace function public.posts_snapshot() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.titulo is distinct from new.titulo) or (old.blocos is distinct from new.blocos) then
    insert into public.posts_versoes(post_id, titulo, blocos, autor_id) values (old.id, old.titulo, old.blocos, auth.uid());
    delete from public.posts_versoes where post_id = old.id and id not in
      (select id from public.posts_versoes where post_id = old.id order by criado desc limit 30);
  end if;
  return new;
end $$;
drop trigger if exists posts_snapshot on public.posts;
create trigger posts_snapshot before update on public.posts for each row execute function public.posts_snapshot();

create table if not exists public.notif_prefs (
  user_id uuid primary key default auth.uid(),
  tipos_off text[] not null default '{}',
  sil_ini integer, sil_fim integer, tz_min integer not null default 0
);
alter table public.notif_prefs enable row level security;
drop policy if exists "prefs: meu" on public.notif_prefs;
create policy "prefs: meu" on public.notif_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.notif_prefs to authenticated;
notify pgrst, 'reload schema';
