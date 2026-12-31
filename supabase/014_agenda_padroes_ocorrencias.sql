-- Agenda de renovação, validade dos padrões e ocorrências dos equipamentos.
-- Agenda e ocorrências só aceitam registros novos (ninguém altera ou apaga pelo site); padrões são alterados por administradores.
create function public.meu_nome() returns text
language sql stable security definer set search_path = '' as $$
  select nome from public.profiles where id = (select auth.uid())
$$;
revoke all on function public.meu_nome() from public, anon;
grant execute on function public.meu_nome() to authenticated;

create table public.renovacao_eventos (
  id bigint generated always as identity primary key,
  chave text not null, cliente text not null, ciclo int not null,
  situacao text not null check (situacao in ('contatado','proposta','agendado','recusou','reabrir')),
  data date not null default current_date, retorno date,
  obs text not null default '' check (length(obs) <= 1000),
  por uuid not null default auth.uid(), por_nome text default public.meu_nome(),
  em timestamptz not null default now()
);
create index renovacao_eventos_chave on public.renovacao_eventos (chave, ciclo, id desc);
alter table public.renovacao_eventos enable row level security;
revoke all on public.renovacao_eventos from anon, authenticated;
grant select on public.renovacao_eventos to authenticated;
grant insert (chave, cliente, ciclo, situacao, data, retorno, obs) on public.renovacao_eventos to authenticated;
create policy renovacao_ler on public.renovacao_eventos for select to authenticated using ((select public.is_active()));
create policy renovacao_registrar on public.renovacao_eventos for insert to authenticated with check ((select public.is_active()) and por = (select auth.uid()));

create table public.padroes (
  id bigint generated always as identity primary key,
  empresa text not null check (empresa in ('biomed','eletromed')),
  descricao text not null, certificado text not null, validade date,
  ativo boolean not null default true, atualizado_em timestamptz not null default now()
);
alter table public.padroes enable row level security;
revoke all on public.padroes from anon;
create policy padroes_ler on public.padroes for select to authenticated using ((select public.is_active()));
create policy padroes_admin on public.padroes for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.equip_ocorrencias (
  id bigint generated always as identity primary key,
  chave text not null, data date not null default current_date,
  tipo text not null check (tipo in ('peca','corretiva','observacao')),
  descricao text not null check (length(descricao) between 1 and 1000),
  por uuid not null default auth.uid(), por_nome text default public.meu_nome(),
  em timestamptz not null default now()
);
create index equip_ocorrencias_chave on public.equip_ocorrencias (chave, data desc);
alter table public.equip_ocorrencias enable row level security;
revoke all on public.equip_ocorrencias from anon, authenticated;
grant select on public.equip_ocorrencias to authenticated;
grant insert (chave, data, tipo, descricao) on public.equip_ocorrencias to authenticated;
create policy ocorrencias_ler on public.equip_ocorrencias for select to authenticated using ((select public.is_active()));
create policy ocorrencias_registrar on public.equip_ocorrencias for insert to authenticated with check ((select public.is_active()) and por = (select auth.uid()));
