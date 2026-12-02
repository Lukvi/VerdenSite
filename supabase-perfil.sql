-- Perfil personalizável: frase e cor de destaque. Rode uma vez no SQL Editor do Supabase.
alter table public.profiles add column if not exists frase text default '';
alter table public.profiles add column if not exists destaque text default 'ouro';
notify pgrst, 'reload schema';
alter table public.profiles add column if not exists moldura text default 'simples';
alter table public.profiles add column if not exists brasao text default '';
notify pgrst, 'reload schema';
