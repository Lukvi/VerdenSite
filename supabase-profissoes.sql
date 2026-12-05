-- =====================================================================
--  VERDEN · Profissões pelo site: criar, entregar encomendas, receitas secretas, preços dos materiais.
--  Rode DEPOIS do supabase-cronista.sql. Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar de novo.
-- =====================================================================

-- Preços dos materiais (o bot atualiza a cada 30 minutos; todos os membros leem)
create table if not exists public.material_precos (
    nome       text primary key,
    preco      integer not null default 0,
    base       integer not null default 0,
    atualizado timestamptz not null default now()
);
alter table public.material_precos enable row level security;
drop policy if exists "material_precos: ver" on public.material_precos;
create policy "material_precos: ver" on public.material_precos for select to authenticated using (public.eh_membro());

-- Pedidos ao bot: tipos novos
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
     'pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
     'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
     'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar',
     'ia_historia','ia_npc','ia_item','ia_ganchos','ia_visao',
     'prof_criar','prof_encomenda','prof_conceder'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
                       'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
                       'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar','ia_historia',
                       'prof_criar','prof_encomenda') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
                          'ia_npc','ia_item','ia_ganchos','ia_visao','prof_conceder') and public.eh_mestre())));
