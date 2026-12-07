-- ============================================================================
-- Verden · Cenas e Diário da campanha  (rode DEPOIS do supabase-desejos.sql)
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.
-- ============================================================================
create table if not exists public.cenas (
    id         text primary key,
    nome       text not null,
    titulo     text,
    sessao     text,
    estado     text not null default 'aberta',      -- aberta | pausada | processando | rascunho | erro
    inicio     timestamptz,
    fim        timestamptz,
    resumo     text,
    cronica    text,
    ficha      jsonb not null default '{}'::jsonb,
    n_msgs     integer not null default 0,
    n_trechos  integer not null default 0,
    progresso  text,
    publicada  boolean not null default false,
    avisada    boolean not null default false,
    criado     timestamptz not null default now()
);
create table if not exists public.cena_trechos (
    id      bigserial primary key,
    cena_id text not null references public.cenas(id) on delete cascade,
    seq     integer not null,
    canal   text,
    autor   text,
    tipo    text,                                    -- narracao | fala | acao | rolagem | nota
    texto   text,
    ts      timestamptz,
    pin     boolean not null default false
);
create index if not exists cena_trechos_cena on public.cena_trechos (cena_id, seq);

alter table public.cenas enable row level security;
alter table public.cena_trechos enable row level security;

drop policy if exists "cenas: ver" on public.cenas;
create policy "cenas: ver" on public.cenas for select to authenticated
    using (public.eh_membro() and (publicada or public.eh_mestre()));
drop policy if exists "cenas: mestre edita" on public.cenas;
create policy "cenas: mestre edita" on public.cenas for update to authenticated
    using (public.eh_mestre()) with check (public.eh_mestre());
drop policy if exists "cenas: mestre apaga" on public.cenas;
create policy "cenas: mestre apaga" on public.cenas for delete to authenticated
    using (public.eh_mestre());

drop policy if exists "trechos: ver" on public.cena_trechos;
create policy "trechos: ver" on public.cena_trechos for select to authenticated
    using (public.eh_membro() and exists (select 1 from public.cenas c where c.id = cena_id and (c.publicada or public.eh_mestre())));

-- pedidos do site para o bot (lista completa: inclui tudo o que já existia)
alter table public.bot_pedidos drop constraint if exists bot_pedidos_tipo_check;
alter table public.bot_pedidos add constraint bot_pedidos_tipo_check check (tipo in
    ('comprar','comprar_carrinho','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
     'pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
     'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
     'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar',
     'ia_historia','ia_npc','ia_item','ia_ganchos','ia_visao',
     'prof_criar','prof_encomenda','prof_conceder',
     'oficina_melhorar','oficina_estante',
     'cena_abrir','cena_encerrar','cena_pausar','cena_continuar','cena_nota','cena_reprocessar'));
drop policy if exists "pedidos: criar" on public.bot_pedidos;
create policy "pedidos: criar" on public.bot_pedidos for insert to authenticated
    with check (public.eh_membro() and solicitante = auth.uid() and status = 'pendente'
        and ((tipo in ('comprar','comprar_carrinho','comprar_magia','vender','pagar_jogador','usar','presenca','descartar','aplicar_rank',
                       'guilda_criar','guilda_editar','guilda_dissolver','guilda_convidar','guilda_aceitar','guilda_recusar','guilda_sair','guilda_expulsar','guilda_cargo','guilda_lider','guilda_depositar','guilda_sacar',
                       'profissao_trocar','profissao_sair','personagem_editar','leilao_criar','leilao_lance','leilao_cancelar','ia_historia',
                       'prof_criar','prof_encomenda','oficina_melhorar','oficina_estante') and discord_id = public.meu_discord_id())
             or (tipo in ('pagar_contrato','forjar','forjar_apagar','dar_item','editar_item','ajustar_hp','dar_moneters','dar_xp','dar_pontos_rank','editar_rank','resetar_rank','dar_reputacao','dar_honra',
                          'ia_npc','ia_item','ia_ganchos','ia_visao','prof_conceder',
                          'cena_abrir','cena_encerrar','cena_pausar','cena_continuar','cena_nota','cena_reprocessar') and public.eh_mestre())));
notify pgrst, 'reload schema';
