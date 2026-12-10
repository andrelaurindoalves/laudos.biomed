# Sistema de laudos (EEG e MEB) · Biomed e Eletromed

Versão sem banco de dados: os relatórios ficam guardados **no navegador de quem usa** (no próprio computador).
Nenhum dado de cliente vai para o GitHub.

## Publicar no GitHub Pages (plano gratuito)
1. Extraia o arquivo `laudos-site.zip` no seu computador.
2. No GitHub, clique em **New repository**, dê o nome `laudos`, deixe **Public** e clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file** (ou **Add file → Upload files**).
4. Arraste **todo o conteúdo** da pasta extraída (o `index.html` e as pastas `assets`, `fonts` e `vendor`) e clique em **Commit changes**.
   O `index.html` precisa ficar na raiz do repositório, e não dentro de outra pasta.
5. Vá em **Settings → Pages**. Em **Build and deployment**, escolha **Source: Deploy from a branch**, a branch `main` e a pasta `/ (root)` e clique em **Save**.
6. Em 1 ou 2 minutos o site fica em `https://SEU-USUARIO.github.io/laudos/`.

## Como os dados ficam guardados
- Cada computador e navegador tem a sua própria lista de relatórios.
- Limpar os dados do navegador apaga os relatórios. Use o botão **Backup** com frequência e guarde o arquivo em local seguro (ele contém dados de clientes).
- Para levar os relatórios a outro computador, use **Backup** em um e **Restaurar** no outro.
- Quando quiser que a equipe compartilhe os mesmos relatórios, dá para migrar para a versão com banco de dados (Supabase) e importar o backup.

## Atualizar
Envie os arquivos novos pelo **Add file → Upload files**, substituindo os antigos, e aperte **Ctrl + F5** no navegador.
Os relatórios guardados no navegador não são afetados.
