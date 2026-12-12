# Conectar o Google Calendar à Agenda

Este guia ensina **como a conexão funciona** e **como configurar** (passo a passo, no Google Cloud).
A integração é **opcional** e **somente leitura**: o RITMO lê seus eventos e os mostra na Agenda.
Ele nunca cria, altera nem apaga nada no seu Google.

---

## 1. Como funciona (OAuth 2.0 em português simples)

Você **não** entrega sua senha do Google ao RITMO. Em vez disso:

```
 Você         Front (RITMO)        API (RITMO)               Google
  │  clica "Conectar"  │                 │                      │
  │───────────────────►│  POST /authorize│                      │
  │                    │────────────────►│ cria um "state"      │
  │                    │◄────────────────│ e devolve a URL      │
  │◄───────────────────│ vai para o Google                      │
  │──────────────────────────────────────────────────────────►  │ "O RITMO quer LER sua agenda. Permite?"
  │◄──────────────────────────────────────────────────────────  │ você clica em Permitir
  │  o Google volta para a API com um "code" e o mesmo "state"  │
  │───────────────────────────────►│ confere o state             │
  │                                │ troca code + segredo ─────► │
  │                                │◄──── refresh token ──────── │
  │                                │ guarda CIFRADO no banco     │
  │◄───────────────────────────────│ volta para /agenda?google=conectado
```

Palavras que aparecem:

| Termo | O que é |
|---|---|
| **Client ID / Client Secret** | O "crachá" do **aplicativo** RITMO perante o Google. Você cria no Google Cloud. O *secret* é senha do app: nunca vai para o Git. |
| **code** | Um código de uso único que o Google entrega ao voltar. Sozinho não serve para nada; a API o troca por tokens usando o *secret*. |
| **refresh token** | A "chave" de longa duração para ler sua agenda. Fica **cifrado (AES-256-GCM)** no banco. |
| **access token** | Chave de curta duração (~1 h) usada em cada leitura. Só vive na memória da API. |
| **state** | Um número aleatório de uso único que protege contra falsificação do retorno (ataque CSRF). Expira em 10 minutos. |
| **PKCE** | Um segredo extra por tentativa: mesmo que alguém roube o `code`, não consegue trocá-lo. |
| **scope** | A permissão pedida. Pedimos só `calendar.events.readonly` (ler eventos) e `email` (para mostrar a conta conectada). |

---

## 2. Passo a passo no Google Cloud

Você precisa de uma conta Google (a sua mesma serve). É grátis e não exige cartão.

### 2.1 Criar um projeto
1. Abra <https://console.cloud.google.com/> e entre com a sua conta.
2. No topo, clique no seletor de projetos → **Novo projeto**.
3. Nome: `RITMO` → **Criar**. Depois, selecione o projeto criado.

### 2.2 Ativar a API do Calendar
1. Menu ☰ → **APIs e serviços** → **Biblioteca**.
2. Pesquise **Google Calendar API** → **Ativar**.

### 2.3 Tela de consentimento OAuth
1. **APIs e serviços** → **Tela de permissão OAuth** (às vezes aparece como *Google Auth Platform*).
2. Tipo de usuário: **Externo** → **Criar**.
3. Nome do app: `RITMO`; e-mail de suporte e de contato: o seu.
4. **Escopos** → **Adicionar ou remover escopos** e marque:
   - `.../auth/calendar.events.readonly`
   - `openid` e `.../auth/userinfo.email`
5. **Usuários de teste** → **Adicionar** → coloque **o seu Gmail** (obrigatório enquanto o app estiver em "Teste").
6. Salve.

> **Importante:** em modo **Teste**, o Google expira o *refresh token* depois de **~7 dias**. Quando isso
> acontecer, a conexão some sozinha e é só clicar em "Conectar ao Google" de novo. Para evitar, o app
> precisaria ser publicado e verificado pelo Google, o que não é necessário para uso pessoal.

### 2.4 Criar as credenciais
1. **APIs e serviços** → **Credenciais** → **Criar credenciais** → **ID do cliente OAuth**.
2. Tipo de aplicativo: **Aplicativo da Web**. Nome: `RITMO local`.
3. **URIs de redirecionamento autorizados** → **Adicionar URI** e cole **exatamente**:

   ```
   http://localhost:3000/api/v1/integrations/google/callback
   ```
   (tem que ser idêntico, letra por letra; senão o Google mostra `redirect_uri_mismatch`).
4. **Criar**. Copie o **ID do cliente** e a **chave secreta do cliente**.

### 2.5 Colocar no RITMO
1. Gere a chave que cifra o token no banco (no Git Bash):
   ```bash
   openssl rand -base64 32
   ```
2. No arquivo **`.env`** (na raiz; ele é ignorado pelo Git) acrescente:
   ```env
   RITMO_GOOGLE_CLIENT_ID=<o ID do cliente>
   RITMO_GOOGLE_CLIENT_SECRET=<a chave secreta>
   RITMO_ENCRYPTION_KEY=<a saída do openssl>
   ```
3. Reinicie a API:
   ```bash
   docker compose up -d --build
   ```
4. Abra <http://localhost:3000/agenda> → **Conectar ao Google** → escolha sua conta → **Permitir**.
   (O Google avisa "app não verificado": clique em **Avançado → Acessar RITMO**. É o seu próprio app.)

Pronto: os eventos do Google aparecem na Agenda com visual de "somente leitura" e entram na detecção de conflitos.

---

## 3. Cuidados de segurança

- **Nunca** coloque o *Client Secret* nem a chave de cifragem no Git, em prints ou em conversa. Só no `.env`.
- Se o secret vazar, no Google Cloud clique em **Redefinir chave secreta** e atualize o `.env`.
- Trocar `RITMO_ENCRYPTION_KEY` invalida as conexões já salvas (é só reconectar).
- Para **desconectar**: botão **Desconectar** na Agenda (revoga o acesso no Google e apaga o token daqui).
  Você também pode revogar em <https://myaccount.google.com/permissions>; a API percebe e remove a conexão.
- Em produção use **HTTPS** (a API recusa URLs `http` que não sejam `localhost`) e cadastre o novo URI de
  redirecionamento no Google, ajustando `RITMO_GOOGLE_REDIRECT_URI` e `RITMO_FRONTEND_URL`.

## 4. O que a API faz por baixo (para quem quer entender o código)

| Peça | Papel |
|---|---|
| `GoogleController` | `GET /integrations/google` (situação), `POST /authorize`, `GET /callback`, `DELETE` |
| `GoogleConnectionService` | Cria o `state`/PKCE, conclui a conexão, renova o *access token*, desconecta |
| `GoogleApi` + `GoogleHttpApi` | Interface (Strategy/DIP) e o adaptador que fala com o Google; nos testes é trocado por um falso |
| `TokenCipher` | AES-256-GCM; o id do usuário entra como dado autenticado, então um token copiado para outra linha não decifra |
| `GoogleCalendarService` | Lê os eventos de forma tolerante: se o Google cair, a Agenda continua com os eventos locais |
| `AgendaService` | Junta eventos, tarefas e eventos do Google e marca os conflitos |

Decisões de segurança: permissão mínima (somente leitura), `state` de uso único guardado só como *hash*,
redirecionamento final sempre para um endereço fixo da configuração (nada vindo da URL é refletido),
mensagens de erro genéricas e nenhum token/código em log. Os testes automatizados usam um "Google falso",
por isso rodam sem internet e sem credenciais.
