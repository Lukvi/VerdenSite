-- =====================================================================
--  VERDEN AF · ferramentas de jogatina (tudo em um arquivo)
--  Cole INTEIRO no SQL Editor do Supabase e clique em Run.
--  Pode rodar mais de uma vez sem medo. Rode DEPOIS do supabase-bot.sql e do supabase-social.sql.
--
--  Cria: agenda de sessões, combate do Mestre, favoritos, avisos para o Discord,
--        guildas e histórico enviados pelo bot, e a Forja do Mestre (criar armas, armaduras,
--        itens e magias pelo site).
-- =====================================================================

-- Agenda de sessões -------------------------------------------------
create table if not exists public.sessoes (
    id          uuid primary key default gen_random_uuid(),
    titulo      text not null,
    quando      timestamptz not null,
    local       text not null default 'Discord',
    descricao   text not null default '',
    criado_por  uuid references public.profiles(id) on delete set null default auth.uid(),
    criado      timestamptz not null default now()
);
create table if not exists public.sessoes_rsvp (
    sessao_id   uuid not null references public.sessoes(id) on delete cascade,
    user_id     uuid not null references public.profiles(id) on delete cascade default auth.uid(),
    resposta    text not null check (resposta in ('vou','talvez','nao')),
    atualizado  timestamptz not null default now(),
    primary key (sessao_id, user_id)
);

-- Combate (um quadro só para a mesa toda) ---------------------------
create table if not exists public.combate (
    id          text primary key default 'mesa',
    estado      jsonb not null default '{"ativo":false,"turno":0,"rodada":1,"lista":[]}',
    atualizado  timestamptz not null default now(),
    por         uuid references public.profiles(id) on delete set null
);
insert into public.combate (id) values ('mesa') on conflict (id) do nothing;

-- Favoritos de cada jogador -----------------------------------------
create table if not exists public.favoritos (
    user_id     uuid not null references public.profiles(id) on delete cascade default auth.uid(),
    tipo        text not null,
    ref         text not null,
    titulo      text not null,
    link        text not null,
    criado      timestamptz not null default now(),
    primary key (user_id, tipo, ref)
);

-- Fila de avisos para o Discord (o bot lê, publica e marca como enviado)
create table if not exists public.site_avisos (
    id          uuid primary key default gen_random_uuid(),
    tipo        text not null default 'aviso',
    titulo      text not null,
    texto       text not null default '',
    link        text,
    criado_por  uuid references public.profiles(id) on delete set null default auth.uid(),
    criado      timestamptz not null default now(),
    enviado     boolean not null default false,
    enviado_em  timestamptz
);

-- Enviados pelo bot ---------------------------------------------------
create table if not exists public.bot_guildas (
    nome        text primary key,
    dados       jsonb not null default '{}',
    atualizado  timestamptz not null default now()
);
create table if not exists public.bot_historico (
    id          bigserial primary key,
    discord_id  text not null,
    tipo        text not null,
    texto       text not null,
    criado      timestamptz not null default now()
);
create index if not exists bot_historico_dono on public.bot_historico (discord_id, criado desc);

-- Segurança -----------------------------------------------------------
alter table public.sessoes       enable row level security;
alter table public.sessoes_rsvp  enable row level security;
alter table public.combate       enable row level security;
alter table public.favoritos     enable row level security;
alter table public.site_avisos   enable row level security;
alter table public.bot_guildas   enable row level security;
alter table public.bot_historico enable row level security;

drop policy if exists "sessoes: ver" on public.sessoes;
create policy "sessoes: ver" on public.sessoes for select to authenticated using (public.eh_membro());
drop policy if exists "sessoes: mestre" on public.sessoes;
create policy "sessoes: mestre" on public.sessoes for all to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());

drop policy if exists "rsvp: ver" on public.sessoes_rsvp;
create policy "rsvp: ver" on public.sessoes_rsvp for select to authenticated using (public.eh_membro());
drop policy if exists "rsvp: meu" on public.sessoes_rsvp;
create policy "rsvp: meu" on public.sessoes_rsvp for all to authenticated
    using (public.eh_membro() and user_id = auth.uid())
    with check (public.eh_membro() and user_id = auth.uid());

drop policy if exists "combate: ver" on public.combate;
create policy "combate: ver" on public.combate for select to authenticated using (public.eh_membro());
drop policy if exists "combate: mestre" on public.combate;
create policy "combate: mestre" on public.combate for all to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());

drop policy if exists "favoritos: meus" on public.favoritos;
create policy "favoritos: meus" on public.favoritos for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "avisos: ver" on public.site_avisos;
create policy "avisos: ver" on public.site_avisos for select to authenticated using (public.eh_membro());
drop policy if exists "avisos: mestre" on public.site_avisos;
create policy "avisos: mestre" on public.site_avisos for insert to authenticated with check (public.eh_mestre());

drop policy if exists "guildas: ver" on public.bot_guildas;
create policy "guildas: ver" on public.bot_guildas for select to authenticated using (public.eh_membro());

drop policy if exists "historico: ver" on public.bot_historico;
create policy "historico: ver" on public.bot_historico for select to authenticated
    using (public.eh_membro() and (discord_id = public.meu_discord_id() or public.eh_mestre()));

-- Tempo real ----------------------------------------------------------
do $$
declare t text;
begin
    foreach t in array array['combate','sessoes','sessoes_rsvp','bot_guildas','bot_historico'] loop
        if not exists (select 1 from pg_publication_tables
                       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
            execute format('alter publication supabase_realtime add table public.%I', t);
        end if;
    end loop;
end $$;

-- Forja do Mestre: armas, armaduras, itens e magias criados pelo site -------------
create table if not exists public.bot_forja (
    nome        text primary key,
    tipo        text not null,
    dados       jsonb not null default '{}',
    atualizado  timestamptz not null default now()
);
alter table public.bot_forja enable row level security;
drop policy if exists "forja: ver" on public.bot_forja;
create policy "forja: ver" on public.bot_forja for select to authenticated using (public.eh_membro());

-- tipos de pedido (o Mestre cria: contrato, forjar, apagar, dar item, editar item, ajustar HP)
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank','pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank') and public.eh_mestre())));

do $$
begin
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bot_forja') then
        alter publication supabase_realtime add table public.bot_forja;
    end if;
end $$;


-- Bestiário do Mestre (só o Mestre vê e mexe) ---------------------------------
create table if not exists public.bestiario (
    id          uuid primary key default gen_random_uuid(),
    nome        text not null,
    dados       jsonb not null default '{}',
    criado_por  uuid references public.profiles(id) on delete set null default auth.uid(),
    criado      timestamptz not null default now()
);
alter table public.bestiario enable row level security;
drop policy if exists "bestiario: mestre" on public.bestiario;
create policy "bestiario: mestre" on public.bestiario for all to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());

-- PERMISSÕES (projetos novos do Supabase não liberam sozinhos)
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
