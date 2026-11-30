-- =====================================================================
--  VERDEN AF · ligação com o bot do Discord (tudo em um arquivo)
--  Cole INTEIRO no SQL Editor do Supabase e clique em Run.
--  Pode rodar mais de uma vez sem medo.
-- =====================================================================


-- Dados que qualquer membro aprovado pode ver (nível, HP, guilda, magias...)
create table if not exists public.bot_publico (
    discord_id  text primary key,
    dados       jsonb not null default '{}',
    atualizado  timestamptz not null default now()
);

-- Dados só do próprio jogador e do Mestre (Mønters, inventário, profissões)
create table if not exists public.bot_privado (
    discord_id  text primary key,
    dados       jsonb not null default '{}',
    atualizado  timestamptz not null default now()
);

create or replace function public.meu_discord_id() returns text
language sql stable security definer set search_path = public as $$
    select discord_id from public.profiles where id = auth.uid()
$$;

alter table public.bot_publico enable row level security;
alter table public.bot_privado enable row level security;

-- Só o bot escreve (ele usa a chave secreta, que ignora estas regras).
drop policy if exists bot_publico_ler on public.bot_publico;
create policy bot_publico_ler on public.bot_publico for select
    using (public.eh_membro());

drop policy if exists bot_privado_ler on public.bot_privado;
create policy bot_privado_ler on public.bot_privado for select
    using (public.eh_membro() and (discord_id = public.meu_discord_id() or public.eh_mestre()));

grant select on public.bot_publico, public.bot_privado to authenticated;
grant execute on function public.meu_discord_id() to authenticated;


-- Parte que toda a mesa vê: nome, retrato e atividade
create table if not exists public.bot_personagens (
    id          text primary key,            -- "dono:chave", igual ao do bot
    discord_id  text not null,               -- dono do personagem
    nome        text not null,
    avatar      text,
    msgs        int  not null default 0,
    ultimo      timestamptz,
    atualizado  timestamptz not null default now()
);
create index if not exists bot_personagens_dono on public.bot_personagens (discord_id);

-- Parte privada: ficha e diário (só o dono e o Mestre leem)
create table if not exists public.bot_personagens_priv (
    id          text primary key references public.bot_personagens(id) on delete cascade,
    discord_id  text not null,
    ficha       jsonb not null default '{}',
    diario      text,
    diario_em   timestamptz
);

alter table public.bot_personagens enable row level security;
alter table public.bot_personagens_priv enable row level security;

drop policy if exists bot_personagens_ler on public.bot_personagens;
create policy bot_personagens_ler on public.bot_personagens for select
    using (public.eh_membro());

drop policy if exists bot_personagens_priv_ler on public.bot_personagens_priv;
create policy bot_personagens_priv_ler on public.bot_personagens_priv for select
    using (public.eh_membro() and (discord_id = public.meu_discord_id() or public.eh_mestre()));

grant select on public.bot_personagens, public.bot_personagens_priv to authenticated;

-- ---------------------------------------------------------------------
--  Tempo real: a página atualiza sozinha quando o bot manda dados novos
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
    foreach t in array array['bot_publico','bot_privado','bot_personagens','bot_personagens_priv'] loop
        if not exists (select 1 from pg_publication_tables
                       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
            execute format('alter publication supabase_realtime add table public.%I', t);
        end if;
    end loop;
end $$;

-- ---------------------------------------------------------------------
--  REPAROS (a ligação com o bot depende do ID do Discord no perfil)
-- ---------------------------------------------------------------------

-- 1) O perfil novo passa a guardar o ID do Discord também quando ele vem como "sub".
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare qtd int;
begin
    select count(*) into qtd from public.profiles;
    insert into public.profiles (id, discord_id, nome, avatar, papel, aprovado)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'provider_id', new.raw_user_meta_data->>'sub'),
        coalesce(new.raw_user_meta_data->'custom_claims'->>'global_name',
                 new.raw_user_meta_data->>'full_name',
                 new.raw_user_meta_data->>'name',
                 'Viajante'),
        new.raw_user_meta_data->>'avatar_url',
        case when qtd = 0 then 'mestre' else 'jogador' end,
        qtd = 0
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

-- 2) Perfis que já existem e ficaram sem ID do Discord: preenche a partir do login do Discord
--    (dado confiável, guardado pelo próprio Supabase; o jogador não consegue editar).
do $$
begin
    update public.profiles p
       set discord_id = coalesce(i.identity_data->>'provider_id', i.identity_data->>'sub')
      from auth.identities i
     where i.user_id = p.id and i.provider = 'discord'
       and (p.discord_id is null or p.discord_id = '')
       and coalesce(i.identity_data->>'provider_id', i.identity_data->>'sub') is not null;
exception when others then
    raise notice 'Reparo do ID do Discord ignorado: %', sqlerrm;
end $$;

-- 3) Segurança: o jogador NÃO pode trocar o próprio ID do Discord
--    (senão poderia ler os dados privados de outra pessoa). Só o Mestre pode.
drop policy if exists "perfis: editar o meu" on public.profiles;
create policy "perfis: editar o meu" on public.profiles for update to authenticated
    using (id = auth.uid())
    with check (id = auth.uid() and papel = public.meu_papel() and aprovado = public.meu_aprovado()
                and discord_id is not distinct from public.meu_discord_id());

-- Conferência: mostra quem está com ID do Discord e quem não está.
select nome, papel, aprovado, discord_id from public.profiles order by criado;

-- PERMISSÕES (projetos novos do Supabase não liberam sozinhos)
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
