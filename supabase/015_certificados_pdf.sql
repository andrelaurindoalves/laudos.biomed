-- Certificado em PDF de cada padrão, em bucket privado. Administradores e perfil administrativo enviam; usuários ativos leem.
alter table public.padroes add column calibrado_em date, add column pdf_path text, add column pdf_nome text;
create policy padroes_administrativo_cria on public.padroes for insert to authenticated with check ((select public.is_administrativo()));
create policy padroes_administrativo_altera on public.padroes for update to authenticated using ((select public.is_administrativo())) with check ((select public.is_administrativo()));
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificados', 'certificados', false, 10485760, array['application/pdf']);
create policy certificados_ler on storage.objects for select to authenticated using (bucket_id = 'certificados' and (select public.is_active()));
create policy certificados_enviar on storage.objects for insert to authenticated with check (bucket_id = 'certificados' and ((select public.is_admin()) or (select public.is_administrativo())));
