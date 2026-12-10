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
