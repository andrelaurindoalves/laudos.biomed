# Sistema de laudos (EEG e MEB) · Biomed e Eletromed

Site estático (GitHub Pages). Funciona de dois jeitos:

- **Sem configurar nada:** os relatórios ficam guardados só no navegador de quem usa.
- **Com o banco compartilhado (Supabase) configurado no `config.js`:** todos os usuários, em qualquer computador ou celular, veem os mesmos relatórios, com login.
  Ao entrar pela primeira vez, o app oferece enviar para o banco os relatórios que estavam salvos no navegador.

Nenhum relatório, CPF ou senha fica neste repositório.

## 1. Supabase (banco e login)
1. Crie uma conta em supabase.com e um **New project** (região: *South America – São Paulo*). Guarde a senha do banco.
2. Abra **SQL Editor → New query**, cole todo o conteúdo do arquivo `supabase.sql` e clique em **Run**.
3. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up** (assim ninguém se cadastra sozinho).
4. Em **Authentication → Users → Add user → Create new user**, crie o seu usuário (e-mail e senha) e marque **Auto Confirm User**.
   O **primeiro usuário vira administrador** automaticamente.
5. Em **Project Settings → API** (ou *Data API / API Keys*), copie a **Project URL** e a chave **anon public**.

## 2. Configurar o app
Abra `config.js` e cole os dois valores:
```js
window.LAUDOS_CONFIG = {
  supabaseUrl: 'https://xxxxxxxx.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...'
};
```
A chave *anon public* foi feita para ficar no navegador; quem protege os dados é o login e as regras do `supabase.sql`.
**Nunca** coloque aqui a chave *service_role* nem a senha do banco.

## 3. GitHub Pages
1. No GitHub, crie um repositório **público** (ex.: `laudos`). No plano gratuito, o Pages só funciona em repositório público.
2. **Add file → Upload files**, arraste todos os arquivos e pastas deste pacote (com o `config.js` já preenchido) e clique em **Commit changes**.
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, escolha `main` e `/ (root)` e clique em **Save**.
4. Em 1 ou 2 minutos o site fica em `https://SEU-USUARIO.github.io/laudos/`.
5. (Opcional) Domínio próprio: **Settings → Pages → Custom domain**, e crie no seu provedor de domínio um registro **CNAME** apontando para `SEU-USUARIO.github.io`.

## 4. Usuários
- Crie cada técnico no Supabase (**Authentication → Users → Add user**, com *Auto Confirm User*).
- Ele aparece no app, em **Usuários**, como *desativado*: clique em **Ativar**. Ali também dá para tornar administrador.
- Para quem esqueceu a senha: **Usuários → Definir senha** cria uma senha provisória (só para quem está na tabela `gestores_senha`; veja `supabase/012_senha_provisoria.sql`). Cada um pode trocar a própria senha em **Minha senha**.

## 5. Atualizações
Envie o novo `index.html` (e outros arquivos que vierem no pacote) pelo **Add file → Upload files**, substituindo os antigos.
**Não substitua o `config.js`.** Depois, peça para todos apertarem **Ctrl + F5**.

## 6. Cuidados do plano gratuito
- O Supabase gratuito **pausa o projeto após uma semana com pouca atividade** (avisa por e-mail antes). Se pausar, entre no painel do Supabase e clique em *Restore*.
- O plano gratuito do Supabase **não faz backup automático**: o administrador tem o botão **Backup** na tela inicial, que baixa todos os relatórios. Faça isso com frequência e guarde o arquivo em local seguro (ele contém dados de clientes).

## 7. Proteções do banco
- **Relatório concluído fica travado:** técnicos só visualizam; somente administradores reabrem ou alteram.
- **Histórico:** cada relatório guarda versões (criado, assinado, concluído, reaberto e a cada 15 min de edição). O administrador vê e reabre versões antigas pelo botão **Histórico**.
- **Cópia semanal no banco:** toda segunda-feira o banco guarda uma cópia de todos os relatórios (mantém as 8 últimas).
- **Lembrete de backup:** o administrador vê há quantos dias foi baixado o último **Backup**. Guarde o arquivo fora do Supabase.
- **Projeto sempre ativo:** a tarefa `.github/workflows/manter-ativo.yml` consulta o banco duas vezes por semana. O GitHub desliga tarefas agendadas após 60 dias sem alterações no repositório; se receber esse e-mail, reative em **Actions**.

### Perfis
| Perfil | O que pode fazer |
|---|---|
| **Administrador** | Tudo: excluir, reabrir/alterar concluídos, aprovar solicitações, gerenciar usuários, histórico |
| **Técnico** | Criar, importar, editar e assinar rascunhos; concluir; pedir exclusão ou alteração |
| **Administrativo** | Ver todos os relatórios e baixar PDF; alterar só dados do cliente, Reg. Nº e datas; pedir exclusão ou alteração |

O perfil de cada pessoa é escolhido em **Usuários**.

## 7.1 Solicitações ao administrador
- Somente o **administrador** exclui relatórios, altera ou reabre relatórios concluídos e gerencia usuários.
- Os demais usuários pedem pelo app: **Solicitar exclusão** (na lista) ou **Solicitar alteração** (no relatório concluído), informando o motivo.
- O administrador vê os pedidos no botão **Solicitações (N)**, no topo, e aprova ou recusa. Ao aprovar, o app exclui o relatório ou o reabre como rascunho.

## 8. Código-fonte
O `index.html` é montado a partir da pasta `src/`:
```
python3 src/montar.py
```
- `src/core.js` — telas, modelos de relatório, importação de planilhas e PDF
- `src/store_hybrid.js` — banco compartilhado (Supabase) ou armazenamento no navegador
- `supabase.sql` — estrutura completa do banco (projeto novo); `supabase/` — atualizações para projetos existentes

## Segurança e LGPD

- **Verificação em duas etapas:** administradores precisam do código de um aplicativo autenticador (Google ou Microsoft Authenticator). No primeiro acesso o site mostra um QR code. Se alguém perder o celular, apague o fator em Supabase → Authentication → Users → (usuário) → MFA factors, e a pessoa cadastra de novo no próximo acesso.
- **Senha no primeiro acesso:** quem entra com a senha provisória é obrigado a criar uma senha pessoal (mínimo 10 caracteres).
- **Saída automática:** após 30 minutos sem uso, o site desconecta. Quem marcar "Lembrar deste dispositivo" no login fica conectado por até 30 dias naquele aparelho, sem pedir o código de novo, e só é desconectado após 8 horas sem uso. "Sair" desfaz a opção. Ao sair, os dados locais do navegador são apagados.
- **Prazo de guarda:** todo dia 1º o banco apaga versões do histórico e planilhas originais com mais de 5 anos e pedidos decididos com mais de 2 anos (`supabase/008_seguranca_lgpd.sql`). Os laudos ficam.
- **Aviso de privacidade:** link na tela de login e no topo. Para mostrar o contato do encarregado, acrescente em `config.js`: `privacidade: { contato: 'Nome – e-mail' }`.
- **Sem serviços externos:** fontes e bibliotecas são servidas pelo próprio site, e a política de segurança (CSP) só permite conexões com o Supabase.

### Aba Contatos
Mostra os clientes para renovar a manutenção (feitos em 2025 e não em 2026; feitos em 2026 que vencem em 2027), com e-mail para copiar ou abrir no Outlook. Os e-mails ficam na tabela `clientes_contato` do Supabase, lida só por usuários ativos e alterada só por administradores. **Não** coloque e-mails de clientes neste repositório, que é público.

### Esqueci minha senha e "Não sou um robô"
As duas funções estão no código, mas desligadas no `config.js`. A ordem importa: ligar a proteção no Supabase antes do site impede todos de entrar.
1. **SMTP:** Supabase → Authentication → Emails → SMTP Settings. Sem ele, os e-mails só chegam a membros do projeto.
2. **Endereço:** Authentication → URL Configuration. Em *Site URL* e *Redirect URLs*, use `https://andrelaurindoalves.github.io/laudos.biomed/`.
3. **Modelo do e-mail:** em Authentication → Emails → *Reset password*, o link deve ser `{{ .RedirectTo }}#recuperar={{ .TokenHash }}`. O link padrão não serve: antivírus de e-mail o abrem antes da pessoa e ele perde a validade.
4. No `config.js`, `esqueciSenha: true`.
5. **Turnstile:** crie um widget no Cloudflare para `andrelaurindoalves.github.io`. A *Sitekey* (pública) vai em `turnstileSiteKey`, no `config.js`.
6. Com o site já mostrando a caixa, ligue Authentication → Attack Protection → *Enable CAPTCHA protection* (Turnstile) e cole ali a *Secret key*. **Nunca** coloque a Secret key neste repositório.

### Uso sem internet
O `sw.js` guarda os arquivos do site no aparelho; os laudos feitos sem conexão ficam numa fila do navegador (IndexedDB `laudos-fila`) e sobem sozinhos depois. Se outra pessoa alterou o mesmo laudo nesse tempo, a versão do aparelho vira uma cópia em rascunho.
**Sempre rode `python3 src/montar.py` depois de mudar qualquer arquivo** (inclusive `config.js`, `acomp.js` e `contatos.js`), para o `sw.js` ganhar uma versão nova.

### Certificados dos padrões (PDF)
Na aba **Padrões**, administradores e o perfil administrativo importam o certificado de cada instrumento. Os PDFs ficam no Storage do Supabase, no bucket privado `certificados` (até 10 MB cada), e só abrem com login. Ao trocar o PDF, o arquivo antigo continua guardado no bucket.
