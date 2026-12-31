-- Histórico da planilha "Controle de Calibração": uma linha por Reg. Nº.
-- Usuários ativos leem; só administradores gravam (o site substitui tudo ao importar a planilha).
create table public.planilha_controle (
  id bigint generated always as identity primary key,
  reg text not null,
  ano int not null,
  cod text, cliente text, modelo text, serie text, tipo text not null,
  data date, envio date, envio_txt text, vencimento date, valor numeric(12,2),
  importado_em timestamptz not null default now()
);
create index planilha_controle_ano on public.planilha_controle(ano);
alter table public.planilha_controle enable row level security;
create policy planilha_controle_ler on public.planilha_controle for select to authenticated using ((select public.is_active()));
create policy planilha_controle_admin on public.planilha_controle for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.planilha_controle from anon;
