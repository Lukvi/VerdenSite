-- =====================================================================
--  VERDEN · Guildas e Profissões pelo site. Rode por último, depois dos outros arquivos.
--  Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar quantas vezes quiser.
-- =====================================================================
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
     'pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
     'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
     'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
                       'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
                       'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra') and public.eh_mestre())));

-- Detalhes dos membros (vida, Mønters, nível...): só quem está na guilda e o Mestre veem.
create table if not exists public.bot_guildas_priv (
    nome        text primary key,
    dados       jsonb not null default '{}',
    membros     text[] not null default '{}',
    atualizado  timestamptz not null default now()
);
alter table public.bot_guildas_priv enable row level security;
drop policy if exists "guildas priv: ver" on public.bot_guildas_priv;
create policy "guildas priv: ver" on public.bot_guildas_priv for select to authenticated
    using (public.eh_mestre() or public.meu_discord_id() = any(membros));

notify pgrst, 'reload schema';
