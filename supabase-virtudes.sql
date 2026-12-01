-- Virtudes por PERSONAGEM (só o bot escreve; todos os membros leem).
-- Rode este arquivo inteiro uma vez no SQL Editor do Supabase.
create table if not exists public.personagem_virtudes (
    personagem_id uuid primary key references public.personagens(id) on delete cascade,
    atributos     jsonb   not null default '{}',
    iniciais      int     not null default 7,
    gastos_livres int     not null default 0,
    v             int     not null default 0,
    feitos        jsonb   not null default '[]',
    atualizado    timestamptz not null default now()
);
alter table public.personagem_virtudes enable row level security;
drop policy if exists "virtudes: ler" on public.personagem_virtudes;
create policy "virtudes: ler" on public.personagem_virtudes for select using (public.eh_membro());
grant select on public.personagem_virtudes to authenticated;
grant all on public.personagem_virtudes to service_role;
notify pgrst, 'reload schema';
