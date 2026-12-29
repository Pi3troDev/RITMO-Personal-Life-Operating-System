<div align="center">

<img src="apps/web/public/favicon.svg" width="72" alt="Logo do RITMO" />

# RITMO

**Personal Life Operating System**

Tempo, hábitos, estudos, saúde, fé e dinheiro em um só lugar.

[O que dá para fazer](#o-que-dá-para-fazer) · [Telas](#telas) · [Como rodar](#como-rodar) · [Arquitetura](#arquitetura) · [Segurança](#segurança) · [Testes](#testes-e-qualidade)

</div>

![Tela de entrada do RITMO](docs/screenshots/login.png)

---

## O que dá para fazer

| Grupo | Tela | Para que serve |
|---|---|---|
| **Execução** | Meu Dia | Resumo do dia, foco, linha do tempo, atrasadas, humor, reflexão, post-its e atalhos |
| | Agenda | Dia, semana ou mês, com repetição, conflitos marcados e Google Calendar opcional |
| | Tarefas | Quadro Kanban e lista, com prioridade, prazo, estimativa, área, projeto e objetivo |
| | Projetos | Progresso pelas tarefas, links, logo e atividade do repositório no GitHub |
| **Direção** | Objetivos | Avanço por marcos, quantidade, dinheiro guardado ou porcentagem |
| | Hábitos | Marcação diária, sequências, folgas e gráficos de evolução |
| | Sonhos | Mural com fotos que ganham cor conforme o progresso |
| **Desenvolvimento** | Estudos | Cronômetro de foco, trilhas, tópicos e evolução |
| | Dev Space | Mapa de habilidades, diário de bugs, quadro de fluxos, ideias, vagas e portfólio |
| | Inglês | Cartões com revisão espaçada, aulas, prática, diário de escrita e ditado |
| | Leitura | Estante, ritmo de leitura, previsão de término e citações |
| **Vida** | Saúde | Plano de treino, caminhadas, água, sono e refeições, sem calorias nem nota |
| | Espiritualidade | Leitura bíblica, oração, jejum, devocional, versículos e gratidão |
| | Finanças | Contas, entradas e saídas, planejado x realizado, contas fixas, investimentos e metas |
| **Reflexão** | Revisões | A semana e o mês em números, comparados ao período anterior, com o que você escrever |
| | Insights | Padrões calculados dos seus registros, só com amostra suficiente e sem IA |

No topo fica o sino de **notificações**: tarefas, compromissos, hábitos, contas fixas e prazos, com escolha
do que receber e aviso opcional do navegador.

Funciona no computador e no celular, com tema escuro (preto) e claro.

## Telas

Todos os prints usam dados de exemplo (modo demonstração).

| Meu Dia | Notificações |
|---|---|
| ![Meu Dia](docs/screenshots/meu-dia.png) | ![Caixa de notificações](docs/screenshots/notificacoes.png) |
| **Agenda** | **Tarefas** |
| ![Agenda da semana](docs/screenshots/agenda.png) | ![Quadro Kanban](docs/screenshots/tarefas.png) |
| **Projetos** | **Hábitos** |
| ![Projetos](docs/screenshots/projetos.png) | ![Hábitos](docs/screenshots/habitos.png) |
| **Finanças** | **Saúde** |
| ![Finanças](docs/screenshots/financas.png) | ![Saúde](docs/screenshots/saude.png) |
| **Revisões** | **Insights** |
| ![Revisões](docs/screenshots/revisoes.png) | ![Insights](docs/screenshots/insights.png) |

---

## Tecnologia

| Pasta | O que é | Tecnologia |
|---|---|---|
| [`Api-Ritmo`](Api-Ritmo) | API REST (backend) | Spring Boot 4, Java 21, PostgreSQL 17, Flyway |
| [`apps/web`](apps/web) | Interface (PWA) | React 19, Vite, Tailwind CSS, TanStack Query, Zod |
| [`packages/shared`](packages/shared) | Contratos (schemas Zod) usados pelo front | TypeScript |
| [`docs`](docs) | Briefing, modelo de dados e design system | Markdown |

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
| Saúde | http://localhost:8080/actuator/health |

O compose não sobe se `POSTGRES_PASSWORD` ou `RITMO_JWT_SECRET` estiverem vazios. É de propósito:
não existe segredo padrão. O banco **não** é publicado no seu computador; só a API o enxerga.
Para parar: `docker compose down` (acrescente `-v` para apagar os dados).

### Opção 2 — Desenvolvimento (cada parte na sua máquina)

Pré-requisitos: JDK 21+ (testado com 25), Node 22+, Docker (para o banco e para os testes).

```bash
# 1) Banco de desenvolvimento (PostgreSQL na porta 5433)
docker compose -f Api-Ritmo/docker-compose.yml up -d

# 2) API com o perfil "dev" (usa um segredo de desenvolvimento)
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
├─ review/    revisões semanais e mensais
├─ insight/   padrões calculados dos registros
├─ notification/ avisos e preferências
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
| **Strategy** | `insight/model` (uma regra por classe) e `NoticeSource` (um avisador por assunto) | Um padrão ou aviso novo é uma classe nova, sem mexer nas outras |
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

## Testes e qualidade

```bash
cd Api-Ritmo
./mvnw test                      # 463 testes unitários (rápidos, sem banco)
./mvnw verify                    # + 295 testes de integração (Testcontainers) + cobertura + Checkstyle
./mvnw verify -Pquality          # + SpotBugs e OWASP dependency-check

npm test                         # 338 testes do front e 27 do pacote shared (Vitest)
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

1. Publicação na AWS, com domínio próprio e HTTPS.
2. Notificações por e-mail e com o app fechado, confirmação de e-mail e relatório mensal.
3. Cartão de crédito e parcelas em Finanças.

---

## Limitações conhecidas

- **Finanças:** tudo é digitado (sem banco, cotação ou recomendação); sem cartão de crédito e parcelas.
- **Espiritualidade:** não traz o texto da Bíblia; a leitura abre um site externo quando você clica.
- **Notificações:** aparecem com o app aberto; ainda não há e-mail nem push.
- **Revisões:** não há histórico de adiamentos; "ficaram para depois" são as tarefas com prazo no período e não concluídas até o fim dele.
- **Insights:** mostram coincidências nos seus registros, não causas, e só aparecem com amostra suficiente.
- **Leitura:** o sistema não hospeda nem distribui livros; cada um cadastra os seus, com um link opcional. Não há leitor de PDF, e a sequência conta dias em que a página avançou.
- **Mural dos Sonhos:** as fotos ficam no banco (depois vão para o S3) e não há como compartilhar o mural.
- **Estudos:** o cronômetro fica no navegador (sobrevive a recarregar a página, não passa de um aparelho para outro). Não há módulos, aulas nem materiais, e as sugestões são uma lista fixa. A tela edita as sessões dos últimos 30 dias.
- **Inglês:** as aulas vêm do Google Calendar (só leitura) e são achadas pelo título, com as palavras-chave das configurações. Não há reconhecimento de voz (enviaria áudio a terceiros): a pronúncia usa a voz do navegador. A revisão dos cartões usa uma variação simples do SM-2, com as mesmas contas no servidor e na tela.
- **Dev Space:** o catálogo de habilidades é fixo; o quadro não tem edição em tempo real com outras pessoas e, no celular, abre só para ver. O painel do GitHub mostra os 10 commits mais recentes de até 8 repositórios, sem mapa anual.
- **Objetivos:** cada um tem cor, ícone, o motivo e um prazo opcional, e avança por etapas (marcos), por quantidade, por dinheiro guardado ou pela porcentagem que você informa. Hábitos e tarefas podem apontar para um objetivo. Projetos e reservas de finanças ainda não se ligam a ele.
- **Hábitos:** todos aparecem em cartões (os de hoje primeiro) e um toque marca o dia; cada hábito tem a própria página, com números e calendário; a tabela do mês corrige o passado. Em **Evolução** ficam um anel por hábito, a linha mês a mês, os dias da semana mais fortes e o mapa do ano. Folga não conta nem quebra a sequência, e mudar os dias ou pausar não reescreve o que já passou. No modo demonstração todos funcionam.
- **Meu Dia:** a aba *Hoje* traz foco, linha do tempo, tarefas atrasadas, atalhos, uma frase por dia (365, em `apps/web/src/features/day/quotes.ts`), humor e reflexão, post-its e os projetos em andamento (até 3). As abas *Semana* e *Mês* mostram o que aconteceu, sem nota nem meta.
- **Histórico de conclusões:** para os números não sumirem quando uma tarefa é excluída, o RITMO guarda quando ela foi concluída, a área e a estimativa (nunca o título). Reabrir a tarefa remove o registro, e excluir a conta apaga tudo.
- **Capturas que não são tarefa** (ideia, nota…) ainda não existem na API; só "Tarefa" funciona.
- **Agenda (limites atuais):** a repetição aceita só diária, semanal e "dias úteis" (qualquer outra regra é recusada de propósito); editar uma ocorrência muda a série inteira; o lembrete (`reminderMinutes`) é guardado, mas o aviso é por dia, não minutos antes; eventos não se ligam a metas.
- **Google Calendar:** só leitura e só o calendário principal; eventos do Google não são editáveis aqui, e até 1.250 por consulta. Em modo "Teste" do Google Cloud o acesso expira em ~7 dias (basta reconectar). Veja [`docs/GOOGLE_CALENDAR.md`](docs/GOOGLE_CALENDAR.md).
- **GitHub:** só leitura; mostra os 10 itens mais recentes de cada lista e a última execução do Actions, lidos na hora (sem webhooks). A renovação de token é coordenada em memória (uma instância da API). Projetos não se ligam a metas.
- **Tarefas ainda sem:** subtarefas (*checklist*), recorrência e meta. A camada `spring-gateway.ts` devolve esses campos vazios.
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
