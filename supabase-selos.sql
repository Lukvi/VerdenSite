-- Selos de personagem: títulos narrativos que o Mestre entrega e aparecem no perfil.
create table if not exists selos_perso (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  nome text not null,
  icone text not null default '🏅',
  cor text not null default 'ouro',
  descricao text not null default '',
  dado_por uuid default auth.uid(),
  criado timestamptz not null default now()
);
create index if not exists selos_perso_user on selos_perso(user_id);
alter table selos_perso enable row level security;
drop policy if exists "selos: ver" on selos_perso;
create policy "selos: ver" on selos_perso for select using (auth.uid() is not null);
drop policy if exists "selos: mestre" on selos_perso;
create policy "selos: mestre" on selos_perso for all using (eh_mestre()) with check (eh_mestre());
notify pgrst, 'reload schema';
