-- Agenda a cópia semanal dos relatórios (segunda-feira, 06:00 UTC) dentro do banco.
create extension if not exists pg_cron;
select cron.unschedule('copia-semanal-laudos') where exists (select 1 from cron.job where jobname = 'copia-semanal-laudos');
select cron.schedule('copia-semanal-laudos', '0 6 * * 1', $$select public.copia_semanal()$$);
select public.copia_semanal();
