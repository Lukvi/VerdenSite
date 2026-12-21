-- ============================================================================
-- Verden · Tabuleiro (mesa virtual com mapa, tokens, névoa e dados)
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.
-- ============================================================================
create table if not exists public.tab_salas (
    id       uuid primary key default gen_random_uuid(),
    nome     text not null default 'Nova cena',
    fundo    text,                                   -- imagem do mapa (url)
    grade    int  not null default 70 check (grade between 20 and 400),
    nevoa    jsonb not null default '{"on":false,"rev":[]}'::jsonb,
    criado   timestamptz not null default now(),
    dono     uuid default auth.uid()
);
create table if not exists public.tab_tokens (
    id      uuid primary key default gen_random_uuid(),
    sala    uuid not null references public.tab_salas(id) on delete cascade,
    nome    text not null default 'Token',
    img     text,
    x       double precision not null default 100,
    y       double precision not null default 100,
    tam     double precision not null default 1 check (tam between .25 and 8),
    dono    uuid,                                    -- quem controla (perfil)
    cor     text,
    hp      int,
    hpmax   int,
    oculto  boolean not null default false,
    criado  timestamptz not null default now()
);
create index if not exists tab_tokens_sala on public.tab_tokens (sala);
alter table public.tab_salas  enable row level security;
alter table public.tab_tokens enable row level security;

drop policy if exists "tab_salas: ver" on public.tab_salas;
create policy "tab_salas: ver" on public.tab_salas for select to authenticated using (public.eh_membro());
drop policy if exists "tab_salas: mestre" on public.tab_salas;
create policy "tab_salas: mestre" on public.tab_salas for all to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());

drop policy if exists "tab_tokens: ver" on public.tab_tokens;
create policy "tab_tokens: ver" on public.tab_tokens for select to authenticated
    using (public.eh_membro() and (not oculto or public.eh_mestre()));
drop policy if exists "tab_tokens: criar" on public.tab_tokens;
create policy "tab_tokens: criar" on public.tab_tokens for insert to authenticated
    with check (public.eh_mestre() or (public.eh_membro() and dono = auth.uid()));
drop policy if exists "tab_tokens: mexer" on public.tab_tokens;
create policy "tab_tokens: mexer" on public.tab_tokens for update to authenticated
    using (public.eh_mestre() or (public.eh_membro() and dono = auth.uid()))
    with check (public.eh_mestre() or (public.eh_membro() and dono = auth.uid()));
drop policy if exists "tab_tokens: apagar" on public.tab_tokens;
create policy "tab_tokens: apagar" on public.tab_tokens for delete to authenticated
    using (public.eh_mestre() or (public.eh_membro() and dono = auth.uid()));

grant select, insert, update, delete on public.tab_salas, public.tab_tokens to authenticated;

-- tempo real
do $$ declare t text; begin
    foreach t in array array['tab_salas','tab_tokens'] loop
        if not exists (select 1 from pg_publication_tables
                       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
            execute format('alter publication supabase_realtime add table public.%I', t);
        end if;
    end loop;
end $$;

-- ============================================================================
-- Versão 2 (pode rodar de novo sem problema)
-- ============================================================================
alter table public.tab_salas  add column if not exists extra   jsonb   not null default '{}'::jsonb;
alter table public.tab_tokens add column if not exists estados text[]  not null default '{}';
alter table public.tab_tokens add column if not exists pc      boolean not null default false;
