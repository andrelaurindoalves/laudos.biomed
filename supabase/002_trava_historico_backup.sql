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
