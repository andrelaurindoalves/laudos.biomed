-- Nome e registro (CFT/CREA) de quem assina os laudos. O registro CFT é o CPF da pessoa: não coloque aqui nem no código.
create table public.assinantes (
  nome text primary key,
  registro text not null,
  executor boolean not null default false,
  responsavel boolean not null default false
);
alter table public.assinantes enable row level security;
revoke all on public.assinantes from anon;
create policy assinantes_ler on public.assinantes for select to authenticated using ((select public.is_active()));
create policy assinantes_admin on public.assinantes for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
