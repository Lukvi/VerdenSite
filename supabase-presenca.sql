create table if not exists public.presenca_config (
  discord_id text primary key,
  ativo boolean not null default false,
  mostrar_hp boolean not null default true,
  mostrar_local boolean not null default true,
  mostrar_detalhes boolean not null default true,
  mostrar_tempo boolean not null default true,
  personagem text,                 -- null = o último que falou
  codigo_hash text unique
);
alter table public.presenca_config add column if not exists visto_programa timestamptz;
create table if not exists public.bot_presenca (
  id text primary key,             -- "dono:chave"
  discord_id text not null,
  nome text not null, avatar text, local text,
  visto timestamptz, inicio timestamptz,
  hp_atual int, hp_total int, raca text, classe text, nivel int
);
alter table public.presenca_config enable row level security;
alter table public.bot_presenca enable row level security;   -- sem política: só o bot e a função abaixo leem
drop policy if exists presenca_minha on public.presenca_config;
create policy presenca_minha on public.presenca_config for all to authenticated
  using (public.eh_membro() and discord_id = public.meu_discord_id())
  with check (public.eh_membro() and discord_id = public.meu_discord_id());
grant select, insert, update on public.presenca_config to authenticated;
grant select, insert, update, delete on public.presenca_config, public.bot_presenca to service_role;

-- O programa do jogador chama isto com o código dele. O que está desligado nem sai do banco.
create or replace function public.presenca_atual(codigo text) returns json
language plpgsql security definer set search_path = public as $$
declare c presenca_config; p bot_presenca; foto text;
begin
  select * into c from presenca_config
   where codigo_hash = encode(sha256(convert_to(codigo, 'UTF8')), 'hex');
  if not found then return json_build_object('erro', 'codigo'); end if;
  update presenca_config set visto_programa = now() where discord_id = c.discord_id;
  if not c.ativo then return null; end if;
  select * into p from bot_presenca
   where discord_id = c.discord_id and (c.personagem is null or id = c.personagem)
   order by visto desc nulls last limit 1;
  if not found then return null; end if;
  -- foto da ficha do site (mesmo nome, ou mesmo primeiro nome); senão a do bot, se não for a padrão do Discord
  select s.avatar into foto from personagens s join profiles f on f.id = s.dono_id
   where f.discord_id::text = c.discord_id and s.avatar like 'https://%'
     and split_part(lower(trim(s.nome)), ' ', 1) = split_part(lower(trim(p.nome)), ' ', 1)
   order by (lower(trim(s.nome)) = lower(trim(p.nome))) desc limit 1;
  if foto is null and p.avatar not like '%/embed/avatars/%' then foto := p.avatar; end if;
  return json_build_object(
    'nome', p.nome, 'avatar', foto, 'visto', p.visto,
    'local', case when c.mostrar_local then p.local end,
    'inicio', case when c.mostrar_tempo then p.inicio end,
    'hp_atual', case when c.mostrar_hp then p.hp_atual end,
    'hp_total', case when c.mostrar_hp then p.hp_total end,
    'raca', case when c.mostrar_detalhes then p.raca end,
    'classe', case when c.mostrar_detalhes then p.classe end,
    'nivel', case when c.mostrar_detalhes then p.nivel end);
end $$;
grant execute on function public.presenca_atual(text) to anon, authenticated;
notify pgrst, 'reload schema';
