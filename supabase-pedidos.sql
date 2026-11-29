-- =====================================================================
--  VERDEN AF · corrige "Você não tem permissão" ao forjar, editar, usar e mexer no HP
--  Cole INTEIRO no SQL Editor do Supabase e clique em Run. Pode rodar quantas vezes quiser.
-- =====================================================================
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp') and public.eh_mestre())));

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.bot_pedidos to authenticated;
grant all on public.bot_pedidos to service_role;
grant execute on function public.eh_membro(), public.eh_mestre(), public.meu_discord_id() to authenticated;

-- Mostra seu perfil: papel precisa ser 'mestre', aprovado = true e discord_id preenchido.
select id, nome, papel, aprovado, discord_id from public.profiles order by papel, nome;
