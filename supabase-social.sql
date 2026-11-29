-- =====================================================================
--  VERDEN AF · rodada social (contratos, loja, classificados, caderno,
--  pedidos ao bot). Cole INTEIRO no SQL Editor do Supabase e clique Run.
--  Pode rodar de novo sem medo. Rode depois do supabase.sql e do supabase-bot.sql.
-- =====================================================================

-- ---------- Contratos e desafios: quem aceitou / entregou ----------
create table if not exists public.contrato_aceites (
    post_id uuid not null references public.posts(id) on delete cascade,
    user_id uuid not null references public.profiles(id) on delete cascade,
    entrega_post_id uuid references public.posts(id) on delete set null,
    nota text not null default '',
    estado text not null default 'aceito' check (estado in ('aceito','entregue','pago','recusado')),
    criado timestamptz not null default now(),
    primary key (post_id, user_id)
);

-- ---------- Loja do Mestre ----------
create table if not exists public.loja_itens (
    id uuid primary key default gen_random_uuid(),
    nome text not null,
    descricao text not null default '',
    preco integer not null default 0 check (preco >= 0),
    imagem text,
    estoque integer,                       -- vazio = ilimitado
    ativo boolean not null default true,
    criado timestamptz not null default now()
);

-- ---------- Classificados (jogadores anunciam trocas e vendas) ----------
create table if not exists public.classificados (
    id uuid primary key default gen_random_uuid(),
    autor_id uuid not null references public.profiles(id) on delete cascade,
    titulo text not null,
    descricao text not null default '',
    preco text not null default '',
    status text not null default 'aberto' check (status in ('aberto','fechado')),
    criado timestamptz not null default now()
);

-- ---------- Caderno de aventura (privado: dono e Mestre) ----------
create table if not exists public.caderno (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    personagem text not null default '',
    tipo text not null default 'nota' check (tipo in ('nota','item','npc','local','xp')),
    titulo text not null default '',
    texto text not null default '',
    criado timestamptz not null default now()
);

-- ---------- Fila de pedidos para o bot (o bot confere tudo antes de agir) ----------
create table if not exists public.bot_pedidos (
    id uuid primary key default gen_random_uuid(),
    tipo text not null check (tipo in ('comprar','pagar_contrato')),
    solicitante uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    discord_id text not null,
    dados jsonb not null default '{}',
    status text not null default 'pendente' check (status in ('pendente','ok','erro')),
    resultado text,
    criado timestamptz not null default now(),
    processado timestamptz
);

-- ---------- Livro-razão: todo Mønter/XP que o site fez o bot dar ou tirar ----------
create table if not exists public.bot_livro (
    chave text primary key,
    discord_id text not null,
    tipo text not null,
    monters integer not null default 0,
    xp integer not null default 0,
    descricao text not null default '',
    criado timestamptz not null default now()
);

create index if not exists aceites_user_idx on public.contrato_aceites (user_id);
create index if not exists caderno_user_idx on public.caderno (user_id, criado desc);
create index if not exists pedidos_status_idx on public.bot_pedidos (status, criado);
create index if not exists livro_disc_idx on public.bot_livro (discord_id, criado desc);

-- ---------- Catálogo que o bot manda para o site (o Mestre escolhe o que vender) ----------
create table if not exists public.bot_catalogo (
    nome text primary key,
    categoria text not null default '',
    descricao text not null default '',
    preco integer not null default 0,
    atualizado timestamptz not null default now()
);
alter table public.loja_itens add column if not exists categoria text not null default '';

-- ---------- Segurança ----------
alter table public.contrato_aceites enable row level security;
alter table public.loja_itens       enable row level security;
alter table public.classificados    enable row level security;
alter table public.caderno          enable row level security;
alter table public.bot_pedidos      enable row level security;
alter table public.bot_livro        enable row level security;
alter table public.bot_catalogo     enable row level security;

drop policy if exists "aceites: ver" on public.contrato_aceites;
create policy "aceites: ver" on public.contrato_aceites for select to authenticated using (public.eh_membro());
drop policy if exists "aceites: aceitar" on public.contrato_aceites;
create policy "aceites: aceitar" on public.contrato_aceites for insert to authenticated
    with check (public.eh_membro() and user_id = auth.uid() and estado = 'aceito');
drop policy if exists "aceites: atualizar" on public.contrato_aceites;
create policy "aceites: atualizar" on public.contrato_aceites for update to authenticated
    using (public.eh_membro() and (user_id = auth.uid() or public.eh_mestre()))
    with check (public.eh_mestre() or (user_id = auth.uid() and estado in ('aceito','entregue')));
drop policy if exists "aceites: sair" on public.contrato_aceites;
create policy "aceites: sair" on public.contrato_aceites for delete to authenticated
    using (public.eh_membro() and (user_id = auth.uid() or public.eh_mestre()));

drop policy if exists "loja: ver" on public.loja_itens;
create policy "loja: ver" on public.loja_itens for select to authenticated using (public.eh_membro());
drop policy if exists "loja: mestre" on public.loja_itens;
create policy "loja: mestre" on public.loja_itens for all to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());

drop policy if exists "classif: ver" on public.classificados;
create policy "classif: ver" on public.classificados for select to authenticated using (public.eh_membro());
drop policy if exists "classif: criar" on public.classificados;
create policy "classif: criar" on public.classificados for insert to authenticated
    with check (public.eh_membro() and autor_id = auth.uid());
drop policy if exists "classif: editar" on public.classificados;
create policy "classif: editar" on public.classificados for update to authenticated
    using (public.eh_membro() and (autor_id = auth.uid() or public.eh_mestre()))
    with check (autor_id = auth.uid() or public.eh_mestre());
drop policy if exists "classif: apagar" on public.classificados;
create policy "classif: apagar" on public.classificados for delete to authenticated
    using (public.eh_membro() and (autor_id = auth.uid() or public.eh_mestre()));

drop policy if exists "caderno: ver" on public.caderno;
create policy "caderno: ver" on public.caderno for select to authenticated
    using (public.eh_membro() and (user_id = auth.uid() or public.eh_mestre()));
drop policy if exists "caderno: escrever" on public.caderno;
create policy "caderno: escrever" on public.caderno for all to authenticated
    using (public.eh_membro() and user_id = auth.uid())
    with check (public.eh_membro() and user_id = auth.uid());

-- Pedidos: o jogador só pede compra para si mesmo; só o Mestre pede pagamento de contrato.
-- Quem decide e executa é o bot (com a chave secret), que confere preço, saldo e permissões.
drop policy if exists "pedidos: ver" on public.bot_pedidos;
create policy "pedidos: ver" on public.bot_pedidos for select to authenticated
    using (public.eh_membro() and (solicitante = auth.uid() or public.eh_mestre()));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo = 'comprar' and discord_id = public.meu_discord_id()) or (tipo = 'pagar_contrato' and public.eh_mestre())));

drop policy if exists "livro: ver" on public.bot_livro;
create policy "livro: ver" on public.bot_livro for select to authenticated
    using (public.eh_membro() and (discord_id = public.meu_discord_id() or public.eh_mestre()));

-- ---------- Permissões e tempo real ----------
grant select, insert, update, delete on public.contrato_aceites, public.loja_itens, public.classificados, public.caderno to authenticated;
grant select, insert on public.bot_pedidos to authenticated;
grant select on public.bot_livro, public.bot_catalogo to authenticated;

drop policy if exists "catalogo: ver" on public.bot_catalogo;
create policy "catalogo: ver" on public.bot_catalogo for select to authenticated using (public.eh_membro());

do $$
declare t text;
begin
    foreach t in array array['bot_pedidos','bot_livro','contrato_aceites','loja_itens'] loop
        begin
            execute format('alter publication supabase_realtime add table public.%I', t);
        exception when duplicate_object then null;
                  when undefined_object then null;
        end;
    end loop;
end $$;

-- PERMISSÕES (projetos novos do Supabase não liberam sozinhos)
-- Verden Af: libera o acesso às tabelas (resolve "permission denied for table ...")
grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to service_role, authenticated;
