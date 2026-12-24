# RITMO — Personal Life Operating System

Sistema pessoal para organizar a vida num lugar só: tarefas, áreas, rotina e metas.
Este repositório é um monorepo com:

| Pasta | O que é | Tecnologia |
|---|---|---|
| [`Api-Ritmo`](Api-Ritmo) | API REST (backend) | Spring Boot 4, Java 21, PostgreSQL 17, Flyway |
| [`apps/web`](apps/web) | Interface (PWA) | React 19, Vite, TanStack Query, Zod |
| [`packages/shared`](packages/shared) | Contratos (schemas Zod) usados pelo front | TypeScript |
| [`docs`](docs) | Briefing, modelo de dados e design system | Markdown |

> **Estado atual:** a API Spring já entrega **autenticação, perfil, áreas, Meu Dia, tarefas (Kanban), agenda e
> projetos** (com Google Calendar e GitHub opcionais), **Hábitos**, **Objetivos**, **Estudos**, o **Mural dos Sonhos**, o **Dev Space**, o **Inglês**, a **Leitura**, as **Finanças**, a
> **Saúde** e a **Espiritualidade**. Os demais módulos ainda não têm backend: fora do modo demonstração
> aparecem como **"em breve"**.
> Veja [Limitações conhecidas](#limitações-conhecidas).

## Sumário

[O que dá para fazer](#o-que-dá-para-fazer) · [Telas](#telas) · [Como rodar](#como-rodar) · [Arquitetura](#arquitetura) ·
[Segurança](#segurança) · [API](#api) · [Testes](#testes-e-qualidade) ·
[Infraestrutura](#infraestrutura) · [Próximos passos](#próximos-passos) ·
[Limitações](#limitações-conhecidas)

---

## O que dá para fazer

| Tela | Para que serve |
|---|---|
| **Meu Dia** | Foco do dia, linha do tempo, atrasadas, hábitos de hoje, objetivos, humor, reflexão, post-its e atalhos |
| **Agenda** | Compromissos em dia, semana ou mês, com repetição, conflitos marcados e Google Calendar opcional |
| **Tarefas** | Quadro Kanban e lista, com prioridade, prazo, estimativa, área, projeto e objetivo |
| **Projetos** | Progresso calculado pelas tarefas, links, logo e atividade do repositório no GitHub |
| **Objetivos** | Avanço por marcos, quantidade, dinheiro guardado ou porcentagem, ligados a hábitos e tarefas |
| **Hábitos** | Marcação diária, sequências, folgas e gráficos de evolução |
| **Sonhos** | Mural com fotos que ganham cor conforme o progresso, modo inspiração e um sonho por dia no Meu Dia |
| **Estudos** | O que foi estudado hoje, cronômetro de foco, trilhas e tópicos, evolução e sugestões de assuntos |
| **Inglês** | Cartões com revisão espaçada, aulas de conversação lidas do Google Calendar, registro de prática, diário de escrita e ditado |
| **Leitura** | Estante com capas, página em que parou, ritmo e previsão de término, páginas por dia, citações e nota |
| **Finanças** | Contas e saldo, entradas, saídas e transferências, categorias, planejado x realizado, contas fixas, investimentos informados à mão e metas |
| **Saúde** | Plano de treino da semana, treinos e caminhadas com meta semanal, água, sono e refeições. Sem calorias, peso ou nota |
| **Espiritualidade** | Capítulos lidos e meta de leitura, pedidos e momentos de oração, registro de jejum, devocional, versículos e gratidão |
| **Dev Space** | Mapa de habilidades, diário de bugs, quadro de fluxos e telas, ideias de projetos, vagas, painel do GitHub e portfólio público (opcional) |

O layout funciona no computador e no celular, com tema escuro e claro.

## Telas

![Meu Dia](docs/screenshots/meu-dia.png)

| Agenda | Tarefas |
|---|---|
| ![Agenda da semana com conflitos marcados](docs/screenshots/agenda.png) | ![Quadro Kanban](docs/screenshots/tarefas.png) |
| **Projetos** | **Hábitos** |
| ![Projeto com atividade do GitHub](docs/screenshots/projetos.png) | ![Hábitos do dia e tabela do mês](docs/screenshots/habitos.png) |

---

## Como rodar

### Opção 1 — Tudo com Docker (recomendado)

Precisa só de Docker. Sobe banco, API e front.

```bash
cp .env.example .env
# edite o .env: defina POSTGRES_PASSWORD e RITMO_JWT_SECRET (instruções dentro do arquivo)
docker compose up -d --build
```

| Serviço | Endereço |
|---|---|
| Front | http://localhost:3000 |
| API | http://localhost:8080 |
| Swagger (documentação) | http://localhost:8080/swagger-ui.html |
| Saúde | http://localhost:8080/actuator/health |

O compose não sobe se `POSTGRES_PASSWORD` ou `RITMO_JWT_SECRET` estiverem vazios. É de propósito:
não existe segredo padrão. O banco **não** é publicado no seu computador; só a API o enxerga.
Para parar: `docker compose down` (acrescente `-v` para apagar os dados).

### Opção 2 — Desenvolvimento (cada parte na sua máquina)

Pré-requisitos: JDK 21+ (testado com 25), Node 22+, Docker (para o banco e para os testes).

```bash
# 1) Banco de desenvolvimento (PostgreSQL na porta 5433)
docker compose -f Api-Ritmo/docker-compose.yml up -d

# 2) API com o perfil "dev" (segredo de desenvolvimento, Swagger ligado)
cd Api-Ritmo
SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run      # PowerShell: $env:SPRING_PROFILES_ACTIVE="dev"

# 3) Front (outro terminal, na raiz do repositório)
npm install
npm run dev                                            # http://localhost:5173
```

O Vite repassa `/api` para `http://localhost:8080` (mude com `VITE_API_TARGET`).
A porta do banco é **5433** porque a 5432 costuma estar ocupada por outros projetos
(`RITMO_DB_PORT` troca isso).

> O perfil `dev` usa um segredo JWT **público** e só serve para a sua máquina. Nunca use em produção.

### Modo demonstração (sem backend)

```bash
npm run dev:demo -w @ritmo/web
```

O navegador simula a API (MSW) e **todas** as telas funcionam com dados de exemplo.
Há um selo "Modo demonstração" na interface.

---

## Arquitetura

### Visão geral

```mermaid
flowchart LR
    nav([Navegador]) --> web["Nginx + React<br/>porta 3000"]
    web -->|/api| api["API Spring Boot<br/>porta 8080"]
    api --> db[("PostgreSQL 17")]
    api -.->|opcional| google["Google Calendar"]
    api -.->|opcional| github["GitHub"]
```

### MVC por assunto e por camada

A API segue **MVC**. Os pacotes são organizados por assunto e, dentro de cada um, por camada
(`controller/`, `service/`, `repository/`, `model/`, `dto/`). Guia completo:
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

```
br.com.pietroalves.dev.ritmo
├─ auth/      registro, login, refresh, logout, troca de senha
├─ user/      perfil e preferências
├─ area/      áreas da vida (Trabalho, Estudos, Academia…)
├─ task/      quadro Kanban e tarefas
├─ habit/     hábitos, registros diários e sequências
├─ goal/      objetivos, marcos e progresso
├─ study/     trilhas, tópicos e sessões de estudo
├─ dream/     mural dos sonhos e tratamento das fotos
├─ english/   cartões, prática, diário, aulas e resumo do Inglês
├─ reading/   estante, avanço da leitura, capas e citações
├─ finance/   contas, lançamentos, orçamento, contas fixas e metas
├─ health/    treinos, água, sono e refeições
├─ spiritual/ leitura bíblica, oração, jejum, devocional e gratidão
├─ devspace/  habilidades, bugs, ideias, vagas e quadros de fluxos
├─ project/   projetos, links, logo e progresso pelas tarefas
├─ agenda/    eventos, repetição e a agenda de um período
├─ google/    conexão (opcional, só leitura) com o Google Calendar
├─ github/    commits, PRs, issues e CI do repositório de cada projeto (opcional, só leitura)
├─ crypto/    cifragem dos tokens e peças do OAuth
├─ security/  JWT, filtros, rate limit, cabeçalhos
├─ config/    propriedades e beans
└─ common/    exceções, paginação, tratamento de erros
```

Dentro de cada assunto o fluxo é sempre o mesmo:

```
HTTP ─► Controller ─► Service ─► Repository ─► Entity (banco)
          │              │
          └─ DTO (record) = a "View" JSON
```

- **Controller** só traduz HTTP (valida a entrada, chama o service, devolve o DTO).
- **Service** guarda as regras de negócio e a transação.
- **Repository** é a única camada que fala com o banco.
- **Entity** é o modelo; as regras que dependem só dele ficam nele (`Task.moveTo`).
- Entidades nunca saem pela API: só DTOs.

Essas regras são **verificadas por teste** (ArchUnit): um controller que chame um repository direto
quebra o build.

### Padrões de projeto e SOLID

| Padrão | Onde | Por quê |
|---|---|---|
| **Observer** | `UserRegisteredEvent` + 3 *listeners* | Cadastro não conhece as configurações, áreas e quadro padrão: cada um reage ao evento (aberto/fechado) |
| **Strategy / DIP** | `RateLimiter` → `FixedWindowRateLimiter` | O filtro depende da interface; dá para trocar por Redis sem mexer nele |
| **Specification** | `TaskSpecifications` | Filtros combináveis de tarefa sem `if` espalhado |
| **Factory** | `RefreshCookieFactory`, inicializadores padrão | Um lugar só monta o cookie e os dados iniciais |
| **Adapter (front)** | `apps/web/src/lib/spring-gateway.ts` | Traduz o contrato antigo das telas para a API real sem mexer nas features |
| **Rich domain model** | `Task`, `DbEnum` | Regra junto do dado |
| **Injeção por construtor** | todo o código | Sem `@Autowired` em campo (ArchUnit garante) |

### Banco de dados

PostgreSQL 17, esquema versionado com **Flyway** (`db/migration`). O Hibernate roda em
`ddl-auto: validate`: se a entidade e a tabela divergirem, a aplicação não sobe.

---

## Segurança

Segurança foi a prioridade número um. O que está implementado:

**Senhas e contas**
- BCrypt (força 12) com comparação de *hash* falso quando o e-mail não existe, para o tempo de resposta não revelar quais e-mails têm conta.
- Política: 10+ caracteres, no máximo 72 bytes, ao menos uma letra e um número, e não pode conter o e-mail.
- Trocar a senha encerra todas as sessões. Excluir a conta exige a senha.

**Sessão**
- *Access token* JWT (HS256, 15 min), com algoritmo fixado, emissor e tipo conferidos. Fica só na memória do navegador.
- *Refresh token* opaco de 256 bits; no banco guardamos **apenas o SHA-256**. Ele **rotaciona** a cada uso, e reutilizar um token antigo é tratado como roubo: toda a família de tokens é revogada.
- O refresh vai num cookie `HttpOnly`, `SameSite=Strict`, restrito a `/api/v1/auth` (e `Secure` em produção).
- CSRF desativado de propósito: a API é *stateless* e o cookie só vale para o endpoint de refresh, com `SameSite=Strict`.

**Proteção da API**
- Limite de tentativas em login, cadastro e refresh (HTTP 429 com `Retry-After`).
- CORS estrito: lista de origens explícita, `*` é rejeitado na inicialização.
- Cabeçalhos: CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` nas respostas de autenticação.
- Dados isolados por usuário: toda consulta filtra por `userId`; acessar dado de outra pessoa devolve **404**, não 403 (não confirma que o recurso existe).
- Erros no formato RFC 9457 (`ProblemDetail`) sem vazar detalhes internos nem *stack trace*.
- Campos desconhecidos no JSON são rejeitados; tamanho de cabeçalho e de formulário limitados.
- Fotos do Mural: só o dono acessa. O servidor confere o conteúdo e o tamanho antes de abrir a imagem e grava um JPEG novo, sem metadados (como o GPS).
- Actuator expõe só `health`, sem detalhes. Swagger vem **desligado** por padrão.
- O segredo JWT não tem valor padrão (mínimo 32 caracteres) e nunca aparece em log (`toString` mascarado).

**Google Calendar (opcional)**
- OAuth 2.0 *authorization code* com **PKCE (S256)** e `state` de uso único (guardado só como *hash*, expira em 10 min, consumido de forma atômica).
- O `state` também vai num cookie `HttpOnly`: um link de autorização enviado a outra pessoa não conecta nada.
- Permissão mínima: `calendar.events.readonly`. O RITMO nunca escreve no seu Google.
- O *refresh token* é cifrado com **AES-256-GCM** (chave só no ambiente, id do usuário como dado autenticado); o *access token* fica só na memória.
- O retorno do Google redireciona sempre para um endereço fixo da configuração (sem *open redirect*) e com mensagem genérica de erro.
- Se o Google cair ou o usuário revogar o acesso, a Agenda continua com os eventos locais.

**GitHub (opcional)**
- GitHub App só com permissões de **leitura**, restrito aos repositórios que cada usuário escolher.
- Mesmo cuidado do Google no OAuth (PKCE, `state` de uso único e cookie) e tokens cifrados com AES-256-GCM.
- Do link do projeto só se aproveitam `dono/nome` validados de `https://github.com/...`: não dá para fazer a API chamar outro endereço.

**Contêineres**
- Imagens multi-estágio, executando como usuário comum (não-root).
- API com sistema de arquivos somente leitura, `cap_drop: ALL` e `no-new-privileges`.
- Portas publicadas só em `127.0.0.1`; o banco fica numa rede interna.
- Nginx do front com CSP e demais cabeçalhos.

### Variáveis de ambiente

| Variável | Padrão | Para que serve |
|---|---|---|
| `POSTGRES_PASSWORD` | *(obrigatória no Docker)* | Senha do banco |
| `RITMO_JWT_SECRET` | *(obrigatória, 32+ chars)* | Chave que assina os tokens |
| `RITMO_COOKIE_SECURE` | `true` na API, `false` no compose | `true` em produção (HTTPS) |
| `RITMO_ALLOWED_ORIGINS` | `http://localhost:5173` | Origens do front permitidas (CORS) |
| `RITMO_SWAGGER_ENABLED` | `false` | Liga a documentação Swagger |
| `RITMO_JWT_ACCESS_TTL` | `15m` | Vida do access token |
| `RITMO_REFRESH_TTL` | `14d` | Vida do refresh token |
| `RITMO_AUTH_RATE_LIMIT` / `RITMO_AUTH_RATE_WINDOW` | `10` / `1m` | Tentativas por janela, por IP |
| `RITMO_BCRYPT_STRENGTH` | `12` | Custo do BCrypt |
| `RITMO_GOOGLE_CLIENT_ID` / `RITMO_GOOGLE_CLIENT_SECRET` | *(vazio = desligado)* | Credenciais do app no Google Cloud ([guia](docs/GOOGLE_CALENDAR.md)) |
| `RITMO_ENCRYPTION_KEY` | *(exigida pelas integrações)* | Base64 de 32 bytes; cifra os tokens do Google e do GitHub no banco |
| `RITMO_GOOGLE_REDIRECT_URI` / `RITMO_FRONTEND_URL` | `localhost:3000` | Retorno do Google e destino final no front |
| `RITMO_GITHUB_CLIENT_ID` / `RITMO_GITHUB_CLIENT_SECRET` / `RITMO_GITHUB_APP_SLUG` | *(vazio = desligado)* | GitHub App ([guia](docs/GITHUB.md)) |
| `RITMO_GITHUB_REDIRECT_URI` | `localhost:3000` | *Callback URL* do GitHub App |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | localhost:5433 | Conexão com o banco (fora do Docker) |

O `.env` real está no `.gitignore`. Só o `.env.example` (sem valores) vai para o Git.

---

## API

Documentação interativa: **http://localhost:8080/swagger-ui.html** (com `RITMO_SWAGGER_ENABLED=true`).
O contrato em JSON fica em `/v3/api-docs`. Tudo sob `/api/v1`; rotas protegidas exigem
`Authorization: Bearer <accessToken>`.

| Método | Caminho | Descrição |
|---|---|---|
| POST | `/auth/register` | Cria conta (devolve token + cookie de refresh) |
| POST | `/auth/login` | Entra |
| POST | `/auth/refresh` | Troca o refresh por novo par de tokens |
| POST | `/auth/logout` | Encerra esta sessão |
| POST | `/auth/logout-all` | Encerra todas as sessões |
| POST | `/auth/change-password` | Troca a senha |
| GET / PATCH / DELETE | `/users/me` | Ver, editar ou excluir a conta |
| GET | `/day?date=` | Meu Dia: compromissos, tarefas do dia, atrasadas (só em "hoje"), foco e totais |
| PUT | `/day/{date}/focus` | Escolhe até 3 prioridades do dia (`{"taskIds": [...]}`) |
| GET | `/performance?from=&to=` | Concluídas, compromissos e humor por dia, esforço por área e comparação com o período anterior (1 a 62 dias) |
| PUT | `/day/{date}/reflection` | Grava o humor e a reflexão do dia (textos até 4.000 caracteres) |
| GET / POST | `/post-its` | Lista (fixados primeiro) e cola post-its (até 500 caracteres, 50 por conta) |
| PUT / DELETE | `/post-its/{id}` | Edita texto, cor e fixação, ou apaga |
| GET / POST | `/shortcuts` | Lista e cria atalhos (links `http`/`https`, até 24 por conta) |
| PUT / DELETE | `/shortcuts/{id}` | Edita (nome, endereço, cor) ou apaga um atalho |
| GET / PUT / DELETE | `/shortcuts/{id}/logo` | Logo do atalho em PNG, JPG ou WebP até 1 MB (tipo conferido pelos bytes; SVG recusado) |
| GET / POST | `/habits` | Lista (com sequência e taxa de 30 dias) e cria hábitos (até 50 por conta) |
| PUT / DELETE | `/habits/{id}` | Edita, pausa ou retoma; apagar leva os registros junto |
| GET | `/habits/checkins?from=&to=` | Registros de um período (1 a 400 dias) |
| PUT / DELETE | `/habits/{id}/checkins/{date}` | Marca o dia (`done` ou `skipped`, com `value` opcional) ou apaga o registro; datas futuras são recusadas |
| GET / POST | `/goals` | Lista (com marcos, hábitos ligados e contagem de tarefas) e cria objetivos (até 50 por conta) |
| PUT / DELETE | `/goals/{id}` | Edita, pausa ou conquista; apagar leva os marcos e mantém hábitos e tarefas |
| PUT | `/goals/{id}/progress` | Atualiza o número atual (ou a porcentagem informada) |
| POST | `/goals/{id}/milestones` | Acrescenta um marco (até 50 por objetivo) |
| PATCH / DELETE | `/goals/{id}/milestones/{milestoneId}` | Conclui, edita ou apaga um marco |
| GET / POST | `/studies/tracks` | Lista (com o tempo da semana) e cria trilhas (até 50 por conta) |
| PUT / DELETE | `/studies/tracks/{id}` | Edita ou apaga; apagar leva os tópicos e mantém o tempo estudado |
| POST | `/studies/tracks/{id}/topics` | Acrescenta um tópico (até 200 por trilha) |
| GET / PUT / DELETE | `/studies/topics`, `/studies/topics/{id}` | Lista, edita ou apaga tópicos |
| GET / POST | `/studies/sessions` | Sessões de um período (1 a 400 dias) e registro (até 50 por dia; data futura é recusada) |
| PUT / DELETE | `/studies/sessions/{id}` | Corrige ou apaga uma sessão |
| GET | `/studies/summary?date=` | Hoje, semana contra a meta, dias seguidos, últimos 84 dias e o que está planejado |
| GET / POST | `/dreams` | Lista e cria sonhos (até 30 por conta) |
| PUT / DELETE | `/dreams/{id}` | Edita, marca como realizado ou apaga (leva a foto) |
| GET / PUT / DELETE | `/dreams/{id}/image` | Foto em JPEG ou PNG até 8 MB, regravada pelo servidor sem metadados |
| GET | `/dreams/today?date=` | O sonho do dia |
| GET / POST / PUT / DELETE | `/dev/skills` | Habilidades marcadas no mapa (o catálogo fica no front) |
| GET / POST / PUT / DELETE | `/dev/bugs` | Diário de bugs: problema, causa, solução e código |
| GET / POST / PUT / DELETE | `/dev/ideas` | Ideias de projetos, que podem virar um Projeto |
| GET / POST / PUT / DELETE | `/dev/jobs` | Candidaturas a vagas e em que etapa estão |
| GET / POST | `/dev/boards` | Lista e cria quadros de fluxos (até 50) |
| GET / PUT / DELETE | `/dev/boards/{id}` | Abre, salva ou apaga; salvar por cima de uma versão antiga é recusado (409) |
| GET / PUT | `/dev/portfolio` | Configura o portfólio (desligado por padrão) |
| GET | `/public/portfolios/{slug}` | **Pública**, com limite de tentativas: só o que o dono escolheu, sem e-mail; desligado responde 404 |
| GET / POST / PUT / DELETE | `/english/cards` | Cartões de vocabulário (até 3000); `?due=` traz os vencidos |
| POST | `/english/cards/{id}/review` | Avalia um cartão (de novo, difícil, bom ou fácil) e agenda a próxima revisão |
| GET / POST / PUT / DELETE | `/english/practice`, `/english/entries`, `/english/classes` | Minutos de prática, diário de escrita e registro das aulas |
| GET / PUT | `/english/settings` | Palavras-chave das aulas, meta semanal e nível |
| GET | `/english/summary?date=` | Hoje, semana, sequência, cartões e últimos 84 dias |
| GET / POST | `/books` | Lista e adiciona livros (até 300 por conta) |
| PUT / DELETE | `/books/{id}` | Edita dados, situação e nota, ou apaga (leva capa, histórico e citações) |
| PUT | `/books/{id}/progress` | Informa a página atual; registra o que foi lido hoje |
| GET / PUT / DELETE | `/books/{id}/cover` | Capa em JPEG ou PNG até 8 MB, regravada pelo servidor sem metadados |
| GET / DELETE | `/books/{id}/logs` | Histórico de leitura, um registro por dia |
| GET / POST / DELETE | `/books/{id}/quotes` | Citações guardadas do livro |
| GET | `/books/summary` | Páginas hoje e na semana, dias seguidos, lidos no ano e últimos 14 dias |
| GET / POST / PUT / DELETE | `/finance/{accounts,categories,transactions,goals,recurrences}` | Contas, categorias, lançamentos, metas e contas fixas |
| GET / PUT / DELETE | `/finance/budgets`, `/finance/overview` | Planejado por categoria e visão geral do mês |
| GET / POST / PUT / DELETE | `/health/{today,history,plan,workouts,water,sleep,meals,goals}` | Registros de saúde, só do dono |
| GET / PUT / DELETE | `/spiritual/bible/**` | Capítulos lidos e meta de leitura |
| GET / POST / PUT / DELETE | `/spiritual/{prayer-requests,prayer-logs,fasts,devotionals,verses,journal}` | Registros pessoais, só do dono |
| GET / POST | `/areas` | Listar / criar áreas |
| GET / PUT / DELETE | `/areas/{id}` | Ver, editar, remover uma área |
| GET | `/boards/default` | Quadro padrão com suas colunas |
| GET | `/tasks` | Lista paginada (`status`, `areaId`, `projectId`, `page`, `size` ≤ 100) |
| POST | `/tasks` | Cria tarefa |
| GET / PUT / DELETE | `/tasks/{id}` | Ver, editar, remover |
| PATCH | `/tasks/{id}/move` | Move para outra coluna/posição |
| GET / POST | `/projects` | Lista (com o progresso de cada um) e cria projetos |
| GET / PUT / DELETE | `/projects/{id}` | Ver, editar ou apagar (as tarefas ficam, sem o vínculo) |
| GET / PUT / DELETE | `/projects/{id}/logo` | Logo em PNG, JPG ou WebP até 1 MB (tipo conferido pelos bytes; SVG recusado) |
| POST | `/events` | Cria um evento (com repetição diária ou semanal, se quiser) |
| GET / PUT / DELETE | `/events/{id}` | Ver, editar (substitui todos os campos) ou apagar o evento e toda a série |
| GET | `/agenda?from=&to=` | Agenda de 1 a 62 dias (AAAA-MM-DD): eventos com as séries expandidas + tarefas com horário + eventos do Google (se conectado), com os conflitos marcados |
| GET | `/integrations/google` | Situação: servidor configurado? usuário conectado? qual conta? |
| POST | `/integrations/google/authorize` | Devolve a URL da tela de consentimento do Google |
| GET | `/integrations/google/callback` | Retorno do Google (**única rota pública** além do login; valida o `state`) |
| DELETE | `/integrations/google` | Desconecta (revoga no Google e apaga o token) |
| GET / DELETE | `/integrations/github` | Situação da conexão; desconectar |
| POST | `/integrations/github/authorize` | Devolve a URL de autorização do GitHub |
| GET | `/integrations/github/callback` | Retorno do GitHub (rota pública; confere `state` e cookie) |
| GET | `/projects/{id}/github` | Commits, PRs, issues e CI do repositório do projeto |

Ao criar a conta, o sistema cria sozinho as configurações, as **9 áreas** padrão
(Trabalho, Estudos, Programação, Inglês, Academia, Espiritualidade, Leitura, Pessoal, Outros)
e o quadro com 5 colunas (Backlog, A fazer, Em andamento, Em revisão, Concluído).

Erros seguem o RFC 9457:

```json
{ "type": "about:blank", "title": "Dados inválidos", "status": 400,
  "detail": "Há campos inválidos na requisição.", "errors": { "password": "must not be blank" } }
```

---

## Testes e qualidade

```bash
cd Api-Ritmo
./mvnw test                      # 380 testes unitários (rápidos, sem banco)
./mvnw verify                    # + 245 testes de integração (Testcontainers) + cobertura + Checkstyle
./mvnw verify -Pquality          # + SpotBugs e OWASP dependency-check

npm test                         # 307 testes do front e 18 do pacote shared (Vitest)
npm run typecheck && npm run lint
```

- Os testes de integração sobem um **PostgreSQL 17 de verdade** em contêiner (Testcontainers). Precisa de Docker rodando.
- **JaCoCo** reprova o build se a cobertura de linhas ficar abaixo de **90%** (hoje ~98%).
- **Checkstyle** (`Api-Ritmo/config/checkstyle.xml`) roda no `verify`, inclusive sobre os testes.
- **SpotBugs** (perfil `quality`): análise estática de bugs.
- **OWASP dependency-check** (perfil `quality`): falha com vulnerabilidade de severidade ≥ 7. Use `NVD_API_KEY` para baixar a base sem demora.
- **ArchUnit**: as regras de arquitetura MVC viram teste.
- Testes de segurança cobrem: cabeçalhos, rate limit, reuso de refresh token, isolamento entre usuários, política de senha e CORS.

---

## Infraestrutura

Hoje o sistema roda em contêineres na própria máquina. A publicação na AWS está **planejada**, com
EC2, RDS, S3, filas (SQS), Lambda e envio de e-mail (SES). O desenho, o backup e o custo estimado
estão em [`docs/INFRA.md`](docs/INFRA.md).

---

## Próximos passos

1. Notificações com filas, confirmação de e-mail e relatório mensal.
2. Publicação na AWS, com domínio próprio e HTTPS.

---

## Limitações conhecidas

- **Finanças:** tudo é digitado (sem banco, cotação ou recomendação); sem cartão de crédito e parcelas.
- **Espiritualidade:** não traz o texto da Bíblia; a leitura abre um site externo quando você clica.
- **Módulos sem backend:** Revisões, Insights e Notificações. Só Finanças, Saúde, Espiritualidade, Meu Dia, Tarefas, Agenda, Objetivos, Hábitos, Sonhos, Estudos, Dev Space, Inglês, Leitura, Projetos e Configurações usam a API Spring.
- **Leitura:** o sistema não hospeda nem distribui livros; cada um cadastra os seus, com um link opcional. Não há leitor de PDF, e a sequência conta dias em que a página avançou.
- **Mural dos Sonhos:** as fotos ficam no banco (depois vão para o S3) e não há como compartilhar o mural.
- **Estudos:** o cronômetro fica no navegador (sobrevive a recarregar a página, não passa de um aparelho para outro). Não há módulos, aulas nem materiais, e as sugestões são uma lista fixa. A tela edita as sessões dos últimos 30 dias.
- **Inglês:** as aulas vêm do Google Calendar (só leitura) e são achadas pelo título, com as palavras-chave das configurações. Não há reconhecimento de voz (enviaria áudio a terceiros): a pronúncia usa a voz do navegador. A revisão dos cartões usa uma variação simples do SM-2, com as mesmas contas no servidor e na tela. Lembretes antes da aula ainda não existem.
- **Dev Space:** o catálogo de habilidades é fixo; o quadro não tem edição em tempo real com outras pessoas e, no celular, abre só para ver. O painel do GitHub mostra os 10 commits mais recentes de até 8 repositórios, sem mapa anual.
- **Objetivos:** cada um tem cor, ícone, o motivo e um prazo opcional, e avança por etapas (marcos), por quantidade, por dinheiro guardado ou pela porcentagem que você informa. Hábitos e tarefas podem apontar para um objetivo. Projetos e reservas de finanças ainda não se ligam a ele.
- **Hábitos:** todos aparecem em cartões (os de hoje primeiro) e um toque marca o dia; cada hábito tem a própria página, com números e calendário; a tabela do mês corrige o passado. Em **Evolução** ficam um anel por hábito, a linha mês a mês, os dias da semana mais fortes e o mapa do ano. Folga não conta nem quebra a sequência, e mudar os dias ou pausar não reescreve o que já passou. No modo demonstração todos funcionam.
- **Meu Dia:** a aba *Hoje* traz foco, linha do tempo, tarefas atrasadas, atalhos, uma frase por dia (365, em `apps/web/src/features/day/quotes.ts`), humor e reflexão, post-its e os projetos em andamento (até 3). As abas *Semana* e *Mês* mostram o que aconteceu, sem nota nem meta.
- **Histórico de conclusões:** para os números não sumirem quando uma tarefa é excluída, o RITMO guarda quando ela foi concluída, a área e a estimativa (nunca o título). Reabrir a tarefa remove o registro, e excluir a conta apaga tudo.
- **Capturas que não são tarefa** (ideia, nota…) ainda não existem na API; só "Tarefa" funciona.
- **Agenda (limites atuais):** a repetição aceita só diária, semanal e "dias úteis" (qualquer outra regra é recusada de propósito); editar uma ocorrência muda a série inteira; o lembrete (`reminderMinutes`) é guardado, mas ainda não dispara notificação; eventos não se ligam a metas.
- **Google Calendar:** só leitura e só o calendário principal; eventos do Google não são editáveis aqui, e até 1.250 por consulta. Em modo "Teste" do Google Cloud o acesso expira em ~7 dias (basta reconectar). Veja [`docs/GOOGLE_CALENDAR.md`](docs/GOOGLE_CALENDAR.md).
- **GitHub:** só leitura; mostra os 10 itens mais recentes de cada lista e a última execução do Actions, lidos na hora (sem webhooks). A renovação de token é coordenada em memória (uma instância da API). Projetos não se ligam a metas.
- **Tarefas ainda sem:** subtarefas (*checklist*), recorrência e meta. A camada `spring-gateway.ts` devolve esses campos vazios.
- **Rate limit em memória:** vale para uma instância só. Com várias réplicas, troque por uma implementação com Redis (basta implementar `RateLimiter`).
- **IP do cliente:** o limite usa `X-Forwarded-For` (`forward-headers-strategy: native`). Em produção, deixe só o proxy reverso alcançar a API; no compose ela já fica presa em `127.0.0.1`.
- **OWASP dependency-check** não roda no CI por padrão (precisa de chave da NVD).

---

## Mais documentação

- [`PROJECT.md`](PROJECT.md) — visão do produto e roadmap (parte técnica anterior à migração para Spring; veja o aviso no topo)
- [`TASKS.md`](TASKS.md) — acompanhamento do desenvolvimento
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — como o código está organizado
- [`docs/DATABASE.md`](docs/DATABASE.md) — modelo de dados
- [`docs/INFRA.md`](docs/INFRA.md) — infraestrutura planejada na AWS
- [`docs/GOOGLE_CALENDAR.md`](docs/GOOGLE_CALENDAR.md) — como conectar o Google Calendar (passo a passo)
- [`docs/GITHUB.md`](docs/GITHUB.md) — como criar o GitHub App (passo a passo)
- [`docs/DESIGN.md`](docs/DESIGN.md) — guia visual
- [`Api-Ritmo/README.md`](Api-Ritmo/README.md) — guia da API

---

## Licença

Código aberto sob a [licença MIT](LICENSE): você pode usar, modificar e distribuir, mantendo o aviso de autoria.
