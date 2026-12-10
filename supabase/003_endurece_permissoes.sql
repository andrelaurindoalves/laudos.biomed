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
