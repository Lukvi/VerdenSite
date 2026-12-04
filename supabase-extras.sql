-- Diário de sessão, NPCs com revelação e avisos no celular (push). Rode UMA vez no SQL Editor.

-- 1) Resumo escrito pelo Mestre depois de cada sessão
alter table public.sessoes add column if not exists resumo text not null default '';

-- 2) NPCs: o Mestre decide o que cada jogador já pode ver
create table if not exists public.npcs (
    id       uuid primary key default gen_random_uuid(),
    nome     text not null,
    retrato  text not null default '',
    resumo   text not null default '',
    visivel  boolean not null default false,
    criado   timestamptz not null default now()
);
create table if not exists public.npc_blocos (
    id        uuid primary key default gen_random_uuid(),
    npc_id    uuid not null references public.npcs(id) on delete cascade,
    titulo    text not null,
    texto     text not null default '',
    revelado  boolean not null default false,
    ordem     int not null default 0
);
alter table public.npcs enable row level security;
alter table public.npc_blocos enable row level security;
drop policy if exists "npcs: ver" on public.npcs;
create policy "npcs: ver" on public.npcs for select to authenticated using (public.eh_membro() and (visivel or public.eh_mestre()));
drop policy if exists "npcs: mestre" on public.npcs;
create policy "npcs: mestre" on public.npcs for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());
-- segredos nunca saem do banco para quem não é Mestre: só blocos revelados de NPCs visíveis
drop policy if exists "npc_blocos: ver" on public.npc_blocos;
create policy "npc_blocos: ver" on public.npc_blocos for select to authenticated
    using (public.eh_mestre() or (public.eh_membro() and revelado and exists (select 1 from public.npcs n where n.id = npc_id and n.visivel)));
drop policy if exists "npc_blocos: mestre" on public.npc_blocos;
create policy "npc_blocos: mestre" on public.npc_blocos for all to authenticated using (public.eh_mestre()) with check (public.eh_mestre());

-- 3) Inscrições para avisos no celular (cada pessoa só mexe nas suas)
create table if not exists public.push_subs (
    endpoint  text primary key,
    user_id   uuid not null references public.profiles(id) on delete cascade default auth.uid(),
    dados     jsonb not null,
    criado    timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "push: meu" on public.push_subs;
create policy "push: meu" on public.push_subs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
notify pgrst, 'reload schema';
