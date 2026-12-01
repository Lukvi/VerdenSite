-- Verden Af: Grimório, vender, pagar, usar item e ficar OFF pelo site. Pode rodar mais de uma vez.
create table if not exists public.bot_grimorio (
    nome text primary key,
    categoria text not null default '',
    descricao text not null default '',
    preco integer not null default 0,
    atualizado timestamptz not null default now()
);
alter table public.bot_grimorio add column if not exists emoji text not null default '';
alter table public.bot_grimorio add column if not exists nota text not null default '';
alter table public.bot_grimorio enable row level security;
drop policy if exists "grimorio: ver" on public.bot_grimorio;
create policy "grimorio: ver" on public.bot_grimorio for select to authenticated using (public.eh_membro());

-- aceitar o novo tipo de pedido
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank','pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank') and public.eh_mestre())));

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
