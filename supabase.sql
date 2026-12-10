-- =====================================================================
-- Sistema de laudos (EEG e MEB) · Biomed e Eletromed
-- Cole este script inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (não apaga dados).
-- =====================================================================

-- 1) Tabelas ------------------------------------------------------------
create table if not exists public.profiles (
  id      uuid primary key references auth.users on delete cascade,
  nome    text not null default '',
  email   text,
  admin   boolean not null default false,
  ativo   boolean not null default false,
  criado  timestamptz not null default now()
);

create table if not exists public.reports (
  id         text primary key check (id ~ '^[a-z0-9]{4,40}$'),
  dados      jsonb not null,
  atualizado timestamptz not null default now(),
  autor      uuid references auth.users on delete set null
);
create index if not exists reports_atualizado on public.reports (atualizado desc);

-- 2) Funções de permissão ----------------------------------------------
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo and admin)
$$;

-- 3) Perfil criado automaticamente para cada usuário novo ---------------
--    O primeiro usuário vira administrador e já fica ativo.
--    Os demais entram DESATIVADOS até um administrador ativar no app.
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  select not exists (select 1 from public.profiles) into primeiro;
  insert into public.profiles (id, nome, email, admin, ativo)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'nome', ''), split_part(new.email, '@', 1)),
          new.email, primeiro, primeiro)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Usuários criados antes deste script também ganham perfil.
insert into public.profiles (id, nome, email, admin, ativo, criado)
select u.id, split_part(u.email, '@', 1), u.email, false, false, u.created_at
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Se ainda não houver administrador, o usuário mais antigo vira administrador.
update public.profiles set admin = true, ativo = true
where id = (select id from public.profiles order by criado limit 1)
  and not exists (select 1 from public.profiles where admin);

-- 4) Regras de acesso (Row Level Security) ------------------------------
alter table public.profiles enable row level security;
alter table public.reports  enable row level security;

drop policy if exists "perfis: ver"           on public.profiles;
drop policy if exists "perfis: admin edita"   on public.profiles;
drop policy if exists "relatorios: ver"       on public.reports;
drop policy if exists "relatorios: criar"     on public.reports;
drop policy if exists "relatorios: editar"    on public.reports;
drop policy if exists "relatorios: excluir"   on public.reports;

create policy "perfis: ver" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "perfis: admin edita" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "relatorios: ver" on public.reports
  for select to authenticated using (public.is_active());
create policy "relatorios: criar" on public.reports
  for insert to authenticated with check (public.is_active());
create policy "relatorios: editar" on public.reports
  for update to authenticated using (public.is_active()) with check (public.is_active());
create policy "relatorios: excluir" on public.reports
  for delete to authenticated using (public.is_admin());

-- Quem não fez login não lê nada.
revoke all on public.profiles, public.reports from anon;

-- 5) Lista leve (sem imagens de assinatura e sem a planilha original) ---
create or replace view public.reports_list with (security_invoker = true) as
select r.id, r.atualizado,
  (r.dados #- '{src,texto}' #- '{src,b64}')
  || jsonb_build_object('sig', jsonb_build_object(
       'exec', coalesce(r.dados #> '{sig,exec}', '{}'::jsonb) - 'img'
               || case when r.dados #> '{sig,exec,img}' is not null then '{"img":"assinado"}'::jsonb else '{}'::jsonb end,
       'resp', coalesce(r.dados #> '{sig,resp}', '{}'::jsonb) - 'img'
               || case when r.dados #> '{sig,resp,img}' is not null then '{"img":"assinado"}'::jsonb else '{}'::jsonb end
     )) as dados
from public.reports r;

revoke all on public.reports_list from anon;
grant select on public.reports_list to authenticated;
