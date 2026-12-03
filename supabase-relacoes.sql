-- Árvore de relações (quem conhece quem). Um único quadro, editável só pelo Mestre. Rode uma vez no SQL Editor.
create table if not exists public.site_relacoes (
    id          text primary key default 'mesa',
    dados       jsonb not null default '{"nos":[],"arestas":[]}'::jsonb,
    atualizado  timestamptz not null default now()
);
alter table public.site_relacoes enable row level security;
drop policy if exists "relacoes: ver" on public.site_relacoes;
create policy "relacoes: ver" on public.site_relacoes for select using (public.eh_membro());
drop policy if exists "relacoes: mestre insere" on public.site_relacoes;
create policy "relacoes: mestre insere" on public.site_relacoes for insert with check (public.eh_mestre());
drop policy if exists "relacoes: mestre altera" on public.site_relacoes;
create policy "relacoes: mestre altera" on public.site_relacoes for update using (public.eh_mestre()) with check (public.eh_mestre());
notify pgrst, 'reload schema';
