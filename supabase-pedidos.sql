-- =====================================================================
--  VERDEN AF · libera pedidos do Mestre (forjar, editar, HP, concessões) e cria o Bestiário
--  Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar quantas vezes quiser.
-- =====================================================================
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank','pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank') and public.eh_mestre())));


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

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.bot_pedidos to authenticated;
grant all on public.bot_pedidos to service_role;
grant execute on function public.eh_membro(), public.eh_mestre(), public.meu_discord_id() to authenticated;

-- Mostra seu perfil: papel precisa ser 'mestre', aprovado = true e discord_id preenchido.
select id, nome, papel, aprovado, discord_id from public.profiles order by papel, nome;


-- ---------------------------------------------------------------------
--  Virtudes por PERSONAGEM (só o bot escreve; todos os membros leem)
-- ---------------------------------------------------------------------
create table if not exists public.personagem_virtudes (
    personagem_id uuid primary key references public.personagens(id) on delete cascade,
    atributos     jsonb   not null default '{}',
    iniciais      int     not null default 7,
    gastos_livres int     not null default 0,
    v             int     not null default 0,
    feitos        jsonb   not null default '[]',
    atualizado    timestamptz not null default now()
);
alter table public.personagem_virtudes enable row level security;
drop policy if exists "virtudes: ler" on public.personagem_virtudes;
create policy "virtudes: ler" on public.personagem_virtudes for select using (public.eh_membro());
grant select on public.personagem_virtudes to authenticated;
