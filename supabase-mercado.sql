-- Mercado vivo: preços da loja variam com a procura.
alter table public.loja_itens add column if not exists preco_base integer;
alter table public.loja_itens add column if not exists preco_dyn integer;
alter table public.loja_itens add column if not exists demanda numeric not null default 0;
alter table public.loja_itens add column if not exists tendencia integer not null default 0;
alter table public.loja_itens add column if not exists preco_fixo boolean not null default false;
notify pgrst, 'reload schema';
