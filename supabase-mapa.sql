-- ============================================================================
-- Verden · Mapa compartilhado (Atlas 3D)  — rode DEPOIS do supabase-cenas.sql
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.
-- Linha 'mestre'  = dados completos (notas privadas, segredos): só o Mestre lê.
-- Linha 'publico' = o que os jogadores veem: todos os membros leem.
-- ============================================================================
create table if not exists public.mapa_dados (
    id         text primary key check (id in ('mestre','publico')),
    dados      jsonb not null default '{}'::jsonb,
    atualizado timestamptz not null default now()
);
alter table public.mapa_dados enable row level security;

drop policy if exists "mapa: ver publico" on public.mapa_dados;
create policy "mapa: ver publico" on public.mapa_dados for select to authenticated
    using (id = 'publico' and public.eh_membro());
drop policy if exists "mapa: mestre ve tudo" on public.mapa_dados;
create policy "mapa: mestre ve tudo" on public.mapa_dados for select to authenticated
    using (public.eh_mestre());
drop policy if exists "mapa: mestre grava" on public.mapa_dados;
create policy "mapa: mestre grava" on public.mapa_dados for insert to authenticated
    with check (public.eh_mestre());
drop policy if exists "mapa: mestre atualiza" on public.mapa_dados;
create policy "mapa: mestre atualiza" on public.mapa_dados for update to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());
drop policy if exists "mapa: mestre apaga" on public.mapa_dados;
create policy "mapa: mestre apaga" on public.mapa_dados for delete to authenticated
    using (public.eh_mestre());
