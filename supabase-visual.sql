-- Clima/estação de Verden (escolhido pelo Mestre, visto por todos)
create table if not exists public.mundo_config (
  chave text primary key,
  valor jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now()
);
alter table public.mundo_config enable row level security;
drop policy if exists "mundo: ver" on public.mundo_config;
create policy "mundo: ver" on public.mundo_config for select to authenticated using (true);
drop policy if exists "mundo: mestre" on public.mundo_config;
create policy "mundo: mestre" on public.mundo_config for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());
grant select, insert, update, delete on public.mundo_config to authenticated;
notify pgrst, 'reload schema';
