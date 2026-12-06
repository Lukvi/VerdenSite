-- =====================================================================
--  VERDEN · Catálogo de descobertas, Oficina própria e Mochila.
--  Rode por último. Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar de novo.
-- =====================================================================

-- Quem descobriu cada item primeiro (só o bot grava)
create table if not exists public.descobertas (
    nome      text primary key,
    por_nome  text,
    por_user  uuid references public.profiles(id) on delete set null,
    em        timestamptz,
    antigo    boolean not null default false
);
alter table public.descobertas enable row level security;
drop policy if exists "descobertas: ver" on public.descobertas;
create policy "descobertas: ver" on public.descobertas for select to authenticated using (public.eh_membro());

-- Pedidos ao bot: oficina_melhorar e oficina_estante
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_carrinho','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
     'pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
     'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
     'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar',
     'ia_historia','ia_npc','ia_item','ia_ganchos','ia_visao',
     'prof_criar','prof_encomenda','prof_conceder',
     'oficina_melhorar','oficina_estante'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_carrinho','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
                       'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
                       'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar','ia_historia',
                       'prof_criar','prof_encomenda','oficina_melhorar','oficina_estante') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
                          'ia_npc','ia_item','ia_ganchos','ia_visao','prof_conceder') and public.eh_mestre())));
