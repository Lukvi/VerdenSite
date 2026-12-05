-- =====================================================================
--  VERDEN · Cronista (IA), História do personagem, Visões, Online, Sugestões, Raridade.
--  Rode por último. Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar de novo.
-- =====================================================================

-- Raridade por item da loja (o Mestre escolhe na Forja; vazio = calculada pelo preço)
alter table public.loja_itens add column if not exists raridade text;
alter table public.loja_itens drop constraint if exists loja_itens_raridade_check;
alter table public.loja_itens add constraint loja_itens_raridade_check check (raridade is null or raridade in ('comum','raro','epico','lendario'));

-- ---------- Segredos do personagem (só o dono e o Mestre veem) ----------
create table if not exists public.personagem_segredos (
    personagem_id uuid primary key references public.personagens(id) on delete cascade,
    dono_id       uuid not null references public.profiles(id) on delete cascade,
    texto         text not null default '' check (char_length(texto) <= 2000),
    atualizado    timestamptz not null default now()
);
alter table public.personagem_segredos enable row level security;
drop policy if exists "segredos: ver" on public.personagem_segredos;
create policy "segredos: ver" on public.personagem_segredos for select to authenticated
    using (dono_id = auth.uid() or public.eh_mestre());
drop policy if exists "segredos: criar" on public.personagem_segredos;
create policy "segredos: criar" on public.personagem_segredos for insert to authenticated
    with check (public.eh_membro() and (dono_id = auth.uid() or public.eh_mestre())
        and exists (select 1 from public.personagens p where p.id = personagem_id and p.dono_id = dono_id));
drop policy if exists "segredos: editar" on public.personagem_segredos;
create policy "segredos: editar" on public.personagem_segredos for update to authenticated
    using (dono_id = auth.uid() or public.eh_mestre()) with check (dono_id = auth.uid() or public.eh_mestre());
drop policy if exists "segredos: apagar" on public.personagem_segredos;
create policy "segredos: apagar" on public.personagem_segredos for delete to authenticated
    using (dono_id = auth.uid() or public.eh_mestre());

-- ---------- Limite diário da IA (só o bot grava) ----------
create table if not exists public.ia_uso (
    user_id uuid not null references public.profiles(id) on delete cascade,
    dia     date not null default current_date,
    qtd     integer not null default 0,
    qtd_insp integer not null default 0,
    ultimo  timestamptz not null default now(),
    primary key (user_id, dia)
);
alter table public.ia_uso enable row level security;
drop policy if exists "ia_uso: ver o meu" on public.ia_uso;
create policy "ia_uso: ver o meu" on public.ia_uso for select to authenticated using (user_id = auth.uid());

-- ---------- Visões e sonhos ----------
create table if not exists public.visoes (
    id            uuid primary key default gen_random_uuid(),
    para_id       uuid not null references public.profiles(id) on delete cascade,
    personagem_id uuid references public.personagens(id) on delete set null,
    titulo        text not null default 'Uma visão' check (char_length(titulo) <= 100),
    texto         text not null default '' check (char_length(texto) <= 3000),
    estado        text not null default 'rascunho' check (estado in ('rascunho','enviada')),
    lida          boolean not null default false,
    criado        timestamptz not null default now(),
    enviada       timestamptz
);
alter table public.visoes enable row level security;
drop policy if exists "visoes: mestre" on public.visoes;
create policy "visoes: mestre" on public.visoes for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());
drop policy if exists "visoes: minhas" on public.visoes;
create policy "visoes: minhas" on public.visoes for select to authenticated using (para_id = auth.uid() and estado = 'enviada');

create or replace function public.visao_avisar() returns trigger language plpgsql security definer set search_path = public as $$
begin
    if new.estado = 'enviada' and (tg_op = 'INSERT' or old.estado is distinct from 'enviada') then
        new.enviada := now();
        insert into public.notificacoes (user_id, de_id, tipo, texto) values (new.para_id, auth.uid(), 'visao', 'Você teve uma visão: ' || left(new.titulo, 80));
    end if;
    return new;
end $$;
drop trigger if exists visao_avisar_t on public.visoes;
create trigger visao_avisar_t before insert or update on public.visoes for each row execute function public.visao_avisar();

create or replace function public.visao_lida(vid uuid) returns void language sql security definer set search_path = public as $$
    update public.visoes set lida = true where id = vid and para_id = auth.uid() and estado = 'enviada';
$$;
grant execute on function public.visao_lida(uuid) to authenticated;

-- ---------- Quem está online ----------
create table if not exists public.presenca (
    user_id uuid primary key references public.profiles(id) on delete cascade,
    ultimo  timestamptz not null default now(),
    oculto  boolean not null default false
);
alter table public.presenca enable row level security;   -- sem políticas: só as funções abaixo mexem

create or replace function public.presenca_ping(esconder boolean default false) returns void
language sql security definer set search_path = public as $$
    insert into public.presenca (user_id, ultimo, oculto) select auth.uid(), now(), coalesce(esconder, false) where auth.uid() is not null and public.eh_membro()
    on conflict (user_id) do update set ultimo = now(), oculto = coalesce(esconder, false);
$$;
create or replace function public.quem_online() returns setof uuid
language sql stable security definer set search_path = public as $$
    select user_id from public.presenca
     where public.eh_membro() and ultimo > now() - interval '150 seconds'
       and (not oculto or public.eh_mestre() or user_id = auth.uid());
$$;
grant execute on function public.presenca_ping(boolean) to authenticated;
grant execute on function public.quem_online() to authenticated;

-- ---------- Caixa de sugestões (só o Mestre lê) ----------
create table if not exists public.sugestoes (
    id        uuid primary key default gen_random_uuid(),
    autor_id  uuid not null references public.profiles(id) on delete cascade,
    texto     text not null check (char_length(texto) between 3 and 400),
    lida      boolean not null default false,
    criado    timestamptz not null default now()
);
alter table public.sugestoes enable row level security;
drop policy if exists "sugestoes: enviar" on public.sugestoes;
create policy "sugestoes: enviar" on public.sugestoes for insert to authenticated with check (public.eh_membro() and autor_id = auth.uid());
drop policy if exists "sugestoes: mestre" on public.sugestoes;
create policy "sugestoes: mestre" on public.sugestoes for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());

-- ---------- Pedidos ao bot: tipos novos do Cronista ----------
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
     'pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
     'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
     'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar',
     'ia_historia','ia_npc','ia_item','ia_ganchos','ia_visao'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
                       'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
                       'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar','ia_historia') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
                          'ia_npc','ia_item','ia_ganchos','ia_visao') and public.eh_mestre())));
