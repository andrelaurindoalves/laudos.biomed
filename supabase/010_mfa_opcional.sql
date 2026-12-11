-- 010 · Verificação em duas etapas opcional por usuário (coluna exige_mfa).
-- exige_mfa = false dispensa o código para aquele usuário.
alter table public.profiles add column if not exists exige_mfa boolean not null default true;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and ativo and (not admin or not exige_mfa or public.mfa_ok()))
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and ativo and admin and (not exige_mfa or public.mfa_ok()))
$$;
-- Para dispensar alguém:  update public.profiles set exige_mfa = false where email = '...';
