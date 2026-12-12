# GitHub nos projetos

Com a integração ligada, a página de cada projeto mostra os últimos commits, os pull requests abertos, as
issues abertas e a última execução do GitHub Actions do repositório cadastrado. É **somente leitura**.

A integração é opcional. Quem hospeda o RITMO cria um **GitHub App** uma vez; depois, cada usuário só clica em
"Conectar GitHub" e escolhe quais repositórios liberar.

## 1. Criar o GitHub App (quem hospeda)

1. No GitHub: sua foto → **Settings** → **Developer settings** → **GitHub Apps** → **New GitHub App**.
2. Preencha:

| Campo | Valor |
|---|---|
| GitHub App name | um nome livre, por exemplo `ritmo-seunome` (precisa ser único no GitHub) |
| Homepage URL | `http://localhost:3000` (ou o endereço da sua instalação) |
| Callback URL | `http://localhost:3000/api/v1/integrations/github/callback` |
| Expire user authorization tokens | marcado |
| Request user authorization (OAuth) during installation | desmarcado |
| Enable Device Flow | desmarcado |
| Setup URL | vazio |
| Webhook → Active | **desmarcado** (o RITMO não usa webhooks) |

3. Em **Permissions → Repository permissions**, marque como **Read-only**, e só estas:
   **Actions**, **Contents**, **Issues**, **Pull requests**. (*Metadata* é marcada sozinha.)
4. Não marque nenhuma permissão de organização ou de conta.
5. Em **Where can this GitHub App be installed?** escolha **Any account** se outras pessoas vão usar a sua
   instalação; **Only on this account** se for só você.
6. Clique em **Create GitHub App**.

## 2. Copiar as credenciais

Na página do app recém-criado:

- **Client ID** → `RITMO_GITHUB_CLIENT_ID` (é o *Client ID*, não o *App ID*);
- **Generate a new client secret** → `RITMO_GITHUB_CLIENT_SECRET` (aparece uma única vez);
- o final do endereço público do app, `github.com/apps/<este-pedaço>` → `RITMO_GITHUB_APP_SLUG`.

Não é preciso gerar **private key**.

## 3. Configurar o RITMO

No arquivo `.env` (que não vai para o Git):

```bash
RITMO_GITHUB_CLIENT_ID=...
RITMO_GITHUB_CLIENT_SECRET=...
RITMO_GITHUB_APP_SLUG=...
# A mesma chave usada pelo Google Calendar. Se ainda não tiver: openssl rand -base64 32
RITMO_ENCRYPTION_KEY=...
```

Depois: `docker compose up -d --build`.

## 4. Usar (cada usuário)

1. Edite o projeto e cole o **link do repositório** (`https://github.com/dono/nome`).
2. Na página do projeto, clique em **Conectar GitHub** e autorize.
3. Clique em **Escolher repositórios** e instale o app nos que quiser acompanhar. O app só enxerga esses.

## Segurança

- Permissões **somente de leitura**, limitadas aos repositórios escolhidos.
- OAuth com `state` de uso único, PKCE e um cookie que amarra o fluxo ao navegador que o começou.
- Tokens cifrados no banco (AES-256-GCM), amarrados ao usuário. O token de acesso dura 8 horas e é renovado
  sozinho.
- Nada do repositório é gravado no banco: a API lê do GitHub na hora.
- **Desconectar** revoga o acesso no GitHub e apaga os tokens. O app continua instalado nos repositórios até
  você removê-lo em *Settings → Applications*.

## Quando não aparece

| Mensagem | O que fazer |
|---|---|
| Integração não configurada | Faltam as variáveis do passo 3 |
| Sem acesso ao repositório | **Escolher repositórios** e incluir esse; confira o link |
| Uma seção aparece como indisponível | Falta a permissão correspondente no app (passo 1.3) |
| Erro ao conectar | A *Callback URL* precisa ser idêntica à configurada, e abra o RITMO pelo mesmo endereço |
