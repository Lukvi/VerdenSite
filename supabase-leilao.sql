-- Leilão. Rode UMA vez no SQL Editor (depois do supabase-guildas.sql, que libera os pedidos leilao_*).
create table if not exists public.leilao (
    id             uuid primary key default gen_random_uuid(),
    vendedor_id    uuid references public.profiles(id) on delete set null,
    vendedor_did   text not null,
    vendedor_nome  text not null default '',
    item           text not null,
    qtd            int  not null check (qtd between 1 and 99),
    preco_inicial  int  not null check (preco_inicial >= 1),
    lance_atual    int  not null default 0,
    lance_id       uuid references public.profiles(id) on delete set null,
    lance_did      text,
    lance_nome     text,
    termina        timestamptz not null,
    estado         text not null default 'aberto' check (estado in ('aberto','encerrado','vendido','sem_lance','cancelado')),
    criado         timestamptz not null default now()
);
create index if not exists leilao_estado_idx on public.leilao (estado, termina);
alter table public.leilao enable row level security;
drop policy if exists "leilao: ver" on public.leilao;
create policy "leilao: ver" on public.leilao for select using (public.eh_membro());
-- Só o bot (chave de serviço) escreve: compras, lances e pagamentos passam pelos pedidos.
notify pgrst, 'reload schema';
