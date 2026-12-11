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
