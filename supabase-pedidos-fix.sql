-- =====================================================================
--  VERDEN AF · CORREÇÃO: libera TODOS os tipos de pedido (inclui virtudes). Rode por último.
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

notify pgrst, 'reload schema';
