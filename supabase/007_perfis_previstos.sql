-- =====================================================================
-- Perfis previstos: ao criar um usuário cujo e-mail está nesta tabela,
-- ele já entra ativo, com nome e perfil definidos (sem ativação manual).
-- Cadastre os e-mails pelo SQL Editor, por exemplo:
--   insert into public.perfis_previstos (email, nome, admin, papel)
--   values ('fulano@empresa.com.br', 'Fulano de Tal', false, 'tecnico');
-- =====================================================================
create table if not exists public.perfis_previstos (
  email text primary key,
  nome  text not null,
  admin boolean not null default false,
  papel text not null default 'tecnico' check (papel in ('tecnico', 'administrativo'))
);
alter table public.perfis_previstos enable row level security;
revoke all on public.perfis_previstos from anon, authenticated;

create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean; pv public.perfis_previstos%rowtype;
begin
  select * into pv from public.perfis_previstos where lower(email) = lower(new.email);
  if found then
    insert into public.profiles (id, nome, email, admin, ativo, papel)
    values (new.id, pv.nome, new.email, pv.admin, true, pv.papel)
    on conflict (id) do update set nome = excluded.nome, admin = excluded.admin, ativo = true, papel = excluded.papel;
    return new;
  end if;
  select not exists (select 1 from public.profiles) into primeiro;
  insert into public.profiles (id, nome, email, admin, ativo)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'nome', ''), split_part(new.email, '@', 1)),
          new.email, primeiro, primeiro)
  on conflict (id) do nothing;
  return new;
end $$;
revoke all on function public.novo_usuario() from public, anon, authenticated;
