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

-- ===== 002_trava_historico_backup =====
-- =====================================================================
-- Melhorias: trava de relatório concluído, histórico de alterações,
-- ping para manter o projeto ativo e controle de backup.
-- Rode depois do supabase.sql. Pode rodar de novo sem problema.
-- =====================================================================

-- 1) Histórico de alterações -------------------------------------------
create table if not exists public.reports_hist (
  hid       bigserial primary key,
  report_id text not null,
  dados     jsonb not null,
  status    text,
  acao      text not null,
  em        timestamptz not null default now(),
  por       uuid
);
create index if not exists reports_hist_rep on public.reports_hist (report_id, em desc);
alter table public.reports_hist enable row level security;
drop policy if exists "historico: admin ve" on public.reports_hist;
create policy "historico: admin ve" on public.reports_hist
  for select to authenticated using (public.is_admin());
revoke all on public.reports_hist from anon;

-- 2) Trava + registro no histórico --------------------------------------
--    Relatório concluído só pode ser alterado ou reaberto por administrador.
--    O histórico guarda uma versão a cada mudança de situação, assinatura,
--    ou no máximo a cada 15 minutos de edição (sem a planilha original).
create or replace function public.reports_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  last_em timestamptz;
  last_status text;
  nova_acao text;
begin
  if tg_op = 'DELETE' then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (old.id, old.dados - 'src', old.dados->>'status', 'excluido', auth.uid());
    return old;
  end if;

  if tg_op = 'UPDATE' and coalesce(old.dados->>'status', '') = 'concluido'
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'Relatório concluído: somente um administrador pode alterar ou reabrir.'
      using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    nova_acao := 'criado';
  elsif (old.dados->>'status') is distinct from (new.dados->>'status') then
    nova_acao := case when new.dados->>'status' = 'concluido' then 'concluido' else 'reaberto' end;
  elsif (old.dados #> '{sig}') is distinct from (new.dados #> '{sig}') then
    nova_acao := 'assinatura';
  else
    select h.em, h.status into last_em, last_status
    from public.reports_hist h where h.report_id = new.id order by h.em desc limit 1;
    if last_em is null or last_em < now() - interval '15 minutes' then
      nova_acao := 'editado';
    end if;
  end if;

  if nova_acao is not null then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (new.id, new.dados - 'src', new.dados->>'status', nova_acao, auth.uid());
  end if;
  return new;
end $$;

drop trigger if exists reports_guard on public.reports;
create trigger reports_guard before insert or update or delete on public.reports
  for each row execute function public.reports_guard();

-- 3) Ping (usado pela tarefa automática do GitHub para manter o projeto ativo)
create or replace function public.ping() returns text
language sql stable as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;

-- 4) Controle do último backup baixado ----------------------------------
create table if not exists public.app_meta (
  k text primary key,
  v jsonb not null,
  em timestamptz not null default now()
);
alter table public.app_meta enable row level security;
revoke all on public.app_meta from anon, authenticated;

create or replace function public.marcar_backup(qtd int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Somente administradores.' using errcode = '42501'; end if;
  insert into public.app_meta (k, v, em)
  values ('ultimo_backup', jsonb_build_object('por', auth.uid(), 'qtd', qtd), now())
  on conflict (k) do update set v = excluded.v, em = excluded.em;
end $$;

create or replace function public.info_backup() returns timestamptz
language sql stable security definer set search_path = public as $$
  select em from public.app_meta where k = 'ultimo_backup' and public.is_active()
$$;

revoke all on function public.marcar_backup(int) from public, anon;
revoke all on function public.info_backup() from public, anon;
grant execute on function public.marcar_backup(int) to authenticated;
grant execute on function public.info_backup() to authenticated;

-- 5) Cópia semanal dentro do banco (guarda as 8 últimas) ----------------
create table if not exists public.reports_snapshot (
  sid   bigserial primary key,
  em    timestamptz not null default now(),
  qtd   int not null,
  dados jsonb not null
);
alter table public.reports_snapshot enable row level security;
drop policy if exists "copias: admin ve" on public.reports_snapshot;
create policy "copias: admin ve" on public.reports_snapshot
  for select to authenticated using (public.is_admin());
revoke all on public.reports_snapshot from anon;

create or replace function public.copia_semanal() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.reports_snapshot (qtd, dados)
  select count(*), coalesce(jsonb_agg(jsonb_build_object('id', id, 'dados', dados - 'src')), '[]'::jsonb)
  from public.reports;
  delete from public.reports_snapshot
  where sid not in (select sid from public.reports_snapshot order by em desc limit 8);
end $$;
revoke all on function public.copia_semanal() from public, anon, authenticated;

-- ===== 003_endurece_permissoes =====
-- Endurece permissões (recomendações do Security Advisor do Supabase).
revoke all on function public.novo_usuario() from public, anon, authenticated;
revoke all on function public.reports_guard() from public, anon, authenticated;
revoke all on function public.is_active() from public, anon;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_active() to authenticated;
grant execute on function public.is_admin() to authenticated;
create or replace function public.ping() returns text
language sql stable set search_path = '' as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;
drop policy if exists "meta: ninguem" on public.app_meta;
create policy "meta: ninguem" on public.app_meta for select to authenticated using (false);

-- ===== 004_copia_semanal_agendada =====
-- Agenda a cópia semanal dos relatórios (segunda-feira, 06:00 UTC) dentro do banco.
create extension if not exists pg_cron;
select cron.unschedule('copia-semanal-laudos') where exists (select 1 from cron.job where jobname = 'copia-semanal-laudos');
select cron.schedule('copia-semanal-laudos', '0 6 * * 1', $$select public.copia_semanal()$$);
select public.copia_semanal();

-- ===== 005_solicitacoes =====
-- =====================================================================
-- Solicitações ao administrador: excluir relatório ou alterar relatório
-- concluído. Só o administrador decide (aprova ou recusa).
-- =====================================================================
create table if not exists public.solicitacoes (
  id            bigserial primary key,
  report_id     text not null,
  tipo          text not null check (tipo in ('excluir', 'reabrir')),
  motivo        text not null default '',
  resumo        text not null default '',
  por           uuid not null default auth.uid(),
  em            timestamptz not null default now(),
  status        text not null default 'pendente' check (status in ('pendente', 'aprovada', 'recusada')),
  decidido_por  uuid,
  decidido_em   timestamptz
);
create index if not exists solicitacoes_status on public.solicitacoes (status, em desc);
alter table public.solicitacoes enable row level security;

drop policy if exists "solic: ver"        on public.solicitacoes;
drop policy if exists "solic: pedir"      on public.solicitacoes;
drop policy if exists "solic: decidir"    on public.solicitacoes;
create policy "solic: ver" on public.solicitacoes
  for select to authenticated using (por = auth.uid() or public.is_admin());
create policy "solic: pedir" on public.solicitacoes
  for insert to authenticated with check (public.is_active() and por = auth.uid() and status = 'pendente' and decidido_por is null);
create policy "solic: decidir" on public.solicitacoes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.solicitacoes from anon;
grant usage, select on sequence public.solicitacoes_id_seq to authenticated;

-- ===== 006_perfil_administrativo =====
-- =====================================================================
-- Perfil "administrativo": vê todos os relatórios e só pode alterar
-- dados do cliente, Reg. Nº e datas. Não cria, não importa, não assina.
-- =====================================================================
alter table public.profiles add column if not exists papel text not null default 'tecnico';
alter table public.profiles drop constraint if exists profiles_papel_check;
alter table public.profiles add constraint profiles_papel_check check (papel in ('tecnico', 'administrativo'));

create or replace function public.is_administrativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo and not admin and papel = 'administrativo')
$$;
revoke all on function public.is_administrativo() from public, anon;
grant execute on function public.is_administrativo() to authenticated;

drop policy if exists "relatorios: criar" on public.reports;
create policy "relatorios: criar" on public.reports
  for insert to authenticated with check (public.is_active() and not public.is_administrativo());

create or replace function public.reports_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  last_em timestamptz;
  last_status text;
  nova_acao text;
  livres text[] := array['reg', 'cliente', 'doc', 'cep', 'endereco', 'data'];
begin
  if tg_op = 'DELETE' then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (old.id, old.dados - 'src', old.dados->>'status', 'excluido', auth.uid());
    return old;
  end if;

  if tg_op = 'UPDATE' and coalesce(old.dados->>'status', '') = 'concluido'
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'Relatório concluído: somente um administrador pode alterar ou reabrir.'
      using errcode = '42501';
  end if;

  if tg_op = 'UPDATE' and auth.uid() is not null and public.is_administrativo() then
    if (new.dados - 'id_' - 'fim' - 'updatedAt') is distinct from (old.dados - 'id_' - 'fim' - 'updatedAt')
       or (coalesce(new.dados->'id_', '{}'::jsonb) - livres) is distinct from (coalesce(old.dados->'id_', '{}'::jsonb) - livres)
       or (coalesce(new.dados->'fim', '{}'::jsonb) - 'proxima') is distinct from (coalesce(old.dados->'fim', '{}'::jsonb) - 'proxima') then
      raise exception 'Perfil administrativo: só é permitido alterar dados do cliente, Reg. Nº e datas.'
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'INSERT' then
    nova_acao := 'criado';
  elsif (old.dados->>'status') is distinct from (new.dados->>'status') then
    nova_acao := case when new.dados->>'status' = 'concluido' then 'concluido' else 'reaberto' end;
  elsif (old.dados #> '{sig}') is distinct from (new.dados #> '{sig}') then
    nova_acao := 'assinatura';
  else
    select h.em, h.status into last_em, last_status
    from public.reports_hist h where h.report_id = new.id order by h.em desc limit 1;
    if last_em is null or last_em < now() - interval '15 minutes' then
      nova_acao := 'editado';
    end if;
  end if;

  if nova_acao is not null then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (new.id, new.dados - 'src', new.dados->>'status', nova_acao, auth.uid());
  end if;
  return new;
end $$;
revoke all on function public.reports_guard() from public, anon, authenticated;

-- ===== 007_perfis_previstos =====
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


-- 008 · Segurança e LGPD
-- 1. Administradores só têm poderes com verificação em duas etapas (aal2).
-- 2. Troca de senha obrigatória no primeiro acesso.
-- 3. Prazo de guarda: histórico de versões e pedidos antigos são apagados todo mês.
-- Rode no SQL Editor do Supabase depois dos scripts 002 a 007.

-- 1 · Verificação em duas etapas -------------------------------------------
-- Um administrador que entrou só com a senha (aal1) não lê nem altera nada
-- até confirmar o código do aplicativo autenticador (aal2).
create or replace function public.mfa_ok()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and ativo and (not admin or public.mfa_ok()))
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and ativo and admin and public.mfa_ok())
$$;

-- 2 · Troca de senha no primeiro acesso -------------------------------------
alter table public.profiles add column if not exists senha_trocada boolean not null default false;

-- Quem já entrou no sistema não precisa trocar de novo.
update public.profiles p set senha_trocada = true
from auth.users u where u.id = p.id and u.last_sign_in_at is not null and not p.senha_trocada;

create or replace function public.senha_ok()
returns void language sql security definer set search_path = public as $$
  update public.profiles set senha_trocada = true where id = auth.uid()
$$;

-- 3 · Prazo de guarda ------------------------------------------------------
-- Os laudos ficam guardados. O que é apagado:
--   • versões antigas do histórico com mais de 5 anos;
--   • a planilha original anexada a laudos concluídos há mais de 5 anos;
--   • pedidos de exclusão/reabertura já decididos há mais de 2 anos.
create or replace function public.limpeza_lgpd()
returns jsonb language plpgsql security definer set search_path = public as $$
declare h int; s int; p int;
begin
  delete from public.reports_hist where em < now() - interval '5 years';
  get diagnostics h = row_count;
  update public.reports set dados = dados - 'src'
   where dados ? 'src' and dados->>'status' = 'concluido' and atualizado < now() - interval '5 years';
  get diagnostics s = row_count;
  delete from public.solicitacoes where status <> 'pendente' and decidido_em < now() - interval '2 years';
  get diagnostics p = row_count;
  insert into public.app_meta (k, v, em)
  values ('ultima_limpeza', jsonb_build_object('historico', h, 'planilhas', s, 'pedidos', p), now())
  on conflict (k) do update set v = excluded.v, em = excluded.em;
  return jsonb_build_object('historico', h, 'planilhas', s, 'pedidos', p);
end $$;

-- A retirada da planilha pela limpeza não gera nova versão no histórico.
create or replace function public.reports_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  last_em timestamptz;
  last_status text;
  nova_acao text;
  livres text[] := array['reg', 'cliente', 'doc', 'cep', 'endereco', 'data'];
begin
  if tg_op = 'DELETE' then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (old.id, old.dados - 'src', old.dados->>'status', 'excluido', auth.uid());
    return old;
  end if;
  if tg_op = 'UPDATE' and auth.uid() is null and old.dados ? 'src' and new.dados = (old.dados - 'src') then
    return new;
  end if;
  if tg_op = 'UPDATE' and coalesce(old.dados->>'status', '') = 'concluido'
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'Relatório concluído: somente um administrador pode alterar ou reabrir.'
      using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null and public.is_administrativo() then
    if (new.dados - 'id_' - 'fim' - 'updatedAt') is distinct from (old.dados - 'id_' - 'fim' - 'updatedAt')
       or (coalesce(new.dados->'id_', '{}'::jsonb) - livres) is distinct from (coalesce(old.dados->'id_', '{}'::jsonb) - livres)
       or (coalesce(new.dados->'fim', '{}'::jsonb) - 'proxima') is distinct from (coalesce(old.dados->'fim', '{}'::jsonb) - 'proxima') then
      raise exception 'Perfil administrativo: só é permitido alterar dados do cliente, Reg. Nº e datas.'
        using errcode = '42501';
    end if;
  end if;
  if tg_op = 'INSERT' then
    nova_acao := 'criado';
  elsif (old.dados->>'status') is distinct from (new.dados->>'status') then
    nova_acao := case when new.dados->>'status' = 'concluido' then 'concluido' else 'reaberto' end;
  elsif (old.dados #> '{sig}') is distinct from (new.dados #> '{sig}') then
    nova_acao := 'assinatura';
  else
    select h.em, h.status into last_em, last_status
    from public.reports_hist h where h.report_id = new.id order by h.em desc limit 1;
    if last_em is null or last_em < now() - interval '15 minutes' then
      nova_acao := 'editado';
    end if;
  end if;
  if nova_acao is not null then
    insert into public.reports_hist (report_id, dados, status, acao, por)
    values (new.id, new.dados - 'src', new.dados->>'status', nova_acao, auth.uid());
  end if;
  return new;
end $$;

-- Permissões
revoke all on function public.mfa_ok(), public.senha_ok(), public.limpeza_lgpd() from public, anon;
grant execute on function public.mfa_ok(), public.senha_ok() to authenticated;
revoke all on function public.limpeza_lgpd() from authenticated;

-- Agenda: todo dia 1º, às 04:00 de Brasília (07:00 UTC)
select cron.unschedule('limpeza-lgpd') where exists (select 1 from cron.job where jobname = 'limpeza-lgpd');
select cron.schedule('limpeza-lgpd', '0 7 1 * *', 'select public.limpeza_lgpd()');
