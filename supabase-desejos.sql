-- =====================================================================
--  VERDEN · Lista de desejos e carrinho da loja.
--  Rode por último. Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar de novo.
-- =====================================================================

-- Lista de desejos (privada: cada um vê e mexe só na sua)
create table if not exists public.desejos (
    user_id     uuid not null references public.profiles(id) on delete cascade,
    item        text not null check (char_length(item) between 1 and 80),
    preco_visto integer,
    criado      timestamptz not null default now(),
    primary key (user_id, item)
);
alter table public.desejos enable row level security;
drop policy if exists "desejos: ver os meus" on public.desejos;
create policy "desejos: ver os meus" on public.desejos for select to authenticated using (user_id = auth.uid());
drop policy if exists "desejos: criar" on public.desejos;
create policy "desejos: criar" on public.desejos for insert to authenticated with check (public.eh_membro() and user_id = auth.uid());
drop policy if exists "desejos: apagar" on public.desejos;
create policy "desejos: apagar" on public.desejos for delete to authenticated using (user_id = auth.uid());

-- Avisos já enviados (só o bot grava; evita avisar duas vezes a mesma coisa)
create table if not exists public.desejo_avisos (
    user_id uuid not null references public.profiles(id) on delete cascade,
    ref     text not null,
    criado  timestamptz not null default now(),
    primary key (user_id, ref)
);
alter table public.desejo_avisos enable row level security;

-- Pedido ao bot: comprar o carrinho inteiro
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
notify pgrst, 'reload schema';
