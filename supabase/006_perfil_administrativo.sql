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
