-- Faixas ilustradas editáveis pelo Mestre (uma por área do site). Rode uma vez no SQL Editor.
create table if not exists public.site_faixas (
    area        text primary key,
    imagem      text not null default '',
    titulo      text not null default '',
    texto       text not null default '',
    ate         timestamptz,
    atualizado  timestamptz not null default now()
);
alter table public.site_faixas enable row level security;
drop policy if exists "faixas: ver" on public.site_faixas;
create policy "faixas: ver" on public.site_faixas for select using (public.eh_membro());
drop policy if exists "faixas: mestre insere" on public.site_faixas;
create policy "faixas: mestre insere" on public.site_faixas for insert with check (public.eh_mestre());
drop policy if exists "faixas: mestre altera" on public.site_faixas;
create policy "faixas: mestre altera" on public.site_faixas for update using (public.eh_mestre()) with check (public.eh_mestre());
drop policy if exists "faixas: mestre apaga" on public.site_faixas;
create policy "faixas: mestre apaga" on public.site_faixas for delete using (public.eh_mestre());
notify pgrst, 'reload schema';
