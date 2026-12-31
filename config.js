// Dados do projeto Supabase (Project Settings > API Keys).
// A chave "publishable" pode ficar pública: quem protege os dados são o login e as regras do script supabase.sql.
window.LAUDOS_CONFIG = {
  supabaseUrl: 'https://cstuwpqtqtwccaemegep.supabase.co',
  supabaseAnonKey: 'sb_publishable_6JCJjjM55B1M-l8gOuLR7w_FCiy-pMt',
  // "Não sou um robô": chave pública (Sitekey) do Cloudflare Turnstile. Vazio = desligado.
  turnstileSiteKey: '',
  // Link de nova senha por e-mail. Ligue só depois de configurar o SMTP no Supabase.
  esqueciSenha: false,
  privacidade: { contato: 'André Laurindo, (21) 99622-0024' }
};
