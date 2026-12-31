-- Senha provisória: só quem está em gestores_senha pode definir a senha de outra pessoa.
-- A pessoa é desconectada e obrigada a criar uma senha pessoal no próximo acesso. Cada uso fica registrado.
create table public.gestores_senha (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.senhas_provisorias (
  id bigint generated always as identity primary key,
  alvo uuid not null, por uuid not null, em timestamptz not null default now()
);
alter table public.gestores_senha enable row level security;
alter table public.senhas_provisorias enable row level security;
revoke all on public.gestores_senha, public.senhas_provisorias from anon, authenticated;

create function public.pode_definir_senha() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() and exists (select 1 from public.gestores_senha where user_id = (select auth.uid()))
$$;

create function public.definir_senha_provisoria(alvo uuid, nova text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.pode_definir_senha(), false) then raise exception 'Você não tem permissão para definir senhas.'; end if;
  if alvo is null or alvo = (select auth.uid()) then raise exception 'Use "Minha senha" para trocar a sua própria senha.'; end if;
  if length(coalesce(nova, '')) < 10 or octet_length(nova) > 72 then raise exception 'A senha precisa ter de 10 a 72 caracteres.'; end if;
  update auth.users set encrypted_password = extensions.crypt(nova, extensions.gen_salt('bf', 10)), updated_at = now() where id = alvo;
  if not found then raise exception 'Usuário não encontrado.'; end if;
  update public.profiles set senha_trocada = false where id = alvo;
  delete from auth.sessions where user_id = alvo;
  insert into public.senhas_provisorias (alvo, por) values (alvo, (select auth.uid()));
end $$;
revoke all on function public.pode_definir_senha(), public.definir_senha_provisoria(uuid, text) from public, anon;
grant execute on function public.pode_definir_senha(), public.definir_senha_provisoria(uuid, text) to authenticated;
-- Para autorizar alguém:
--   insert into public.gestores_senha select id from auth.users where email = '...';
