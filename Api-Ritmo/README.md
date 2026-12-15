# Api-Ritmo

API REST do RITMO. Visão geral do projeto, segurança e lista de endpoints: [README da raiz](../README.md).
Este arquivo é o guia de quem vai mexer no código da API.

**Stack:** Spring Boot 4.2, Java 21, PostgreSQL 17, Flyway, JPA/Hibernate, Spring Security,
Nimbus JOSE (JWT), springdoc (Swagger), Lombok.

## Rodando

```bash
docker compose up -d                              # PostgreSQL de desenvolvimento em localhost:5433
SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run # http://localhost:8080  ·  Swagger: /swagger-ui.html
```

Sem o perfil `dev` a API exige `RITMO_JWT_SECRET` (32+ caracteres) e não sobe sem ele.

## Estrutura (MVC por assunto e por camada)

Cada pasta de assunto se divide em `controller/`, `service/`, `repository/`, `model/` e `dto/`
(veja [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)). O resumo abaixo mostra o fluxo de cada um.

```
src/main/java/br/com/pietroalves/dev/ritmo
├─ auth/      AuthController → AuthService → RefreshTokenService → RefreshTokenRepository
├─ user/      UserController → UserService → UserRepository; UserRegisteredEvent (Observer)
├─ area/      AreaController → AreaService → AreaRepository; DefaultAreasInitializer
├─ task/      TaskController/BoardController → TaskService/BoardService → repositórios; TaskSpecifications
├─ habit/     HabitController → HabitService → repositórios; HabitStats (sequências calculadas)
├─ goal/      GoalController → GoalService → repositórios; hábitos e tarefas apontam para o objetivo
├─ study/     StudyController → serviços de trilha, tópico, sessão e resumo → repositórios; StudyCalendar
├─ dream/     DreamController → DreamService/DreamImageService → repositórios; DreamImageProcessor
│              (regrava a foto sem metadados); DreamImageStore (onde a foto é guardada: hoje, o banco)
├─ devspace/  Dev Space: habilidades, diário de bugs, ideias, vagas e quadros (controller → service →
│              repositório para cada um); BoardDocumentValidator (regras do desenho), DevSpaceBodyLimit
├─ project/   ProjectController → ProjectService → repositórios
├─ agenda/    EventController/AgendaController → EventService/AgendaService → EventRepository;
│              Recurrence (regra de repetição), ConflictDetector (blocos que se cruzam)
├─ day/       DayController → DayService/ReflectionService → AgendaService/TaskService e repositórios
├─ note/      PostItController → PostItService → PostItRepository
├─ performance/ PerformanceController → PerformanceService → CompletionService/AgendaService/ReflectionService
├─ shortcut/  ShortcutController → ShortcutService → ShortcutRepository
├─ google/    GoogleController → GoogleConnectionService/GoogleCalendarService → repositórios;
│              GoogleApi (interface) + GoogleHttpApi (adaptador). Opcional; ../docs/GOOGLE_CALENDAR.md
├─ github/    GitHubController → GitHubConnectionService/GitHubActivityService → repositórios;
│              GitHubApi (interface) + GitHubHttpApi (adaptador). Opcional; ../docs/GITHUB.md
├─ crypto/    TokenCipher (AES-GCM), OAuthSecrets (state e PKCE), SafeUrls
├─ security/  SecurityConfig, JwtService, filtros (JWT e rate limit), handlers 401/403
├─ config/    SecurityProperties (validadas), AppConfig, OpenApiConfig
└─ common/    exceções de domínio, PageResponse, WebUrl, LogoImage, GlobalExceptionHandler (RFC 9457)
src/main/resources
├─ application.yaml / application-dev.yaml
└─ db/migration/  V1 (esquema), V2 (refresh_tokens), V3 (eventos), V4 (Google),
                   V5 (projetos), V6 (GitHub), V7 (Meu Dia), V8 (cor e logo dos atalhos), V9 (post-its e reflexão), V10 (histórico de conclusões), V11 (hábitos), V12 (objetivos), V13 (estudos), V14 (Mural dos Sonhos), V15 (Dev Space)  ← Flyway
```

## Como adicionar uma funcionalidade nova

1. **Migração:** crie `V<n>__descricao.sql` em `db/migration` (nunca edite uma migração já aplicada).
2. **Entity (`model/`) + Repository (`repository/`):** sempre com `user_id`; toda consulta filtra pelo usuário logado.
3. **DTOs (`dto/`):** `record` com Bean Validation (`@NotBlank`, `@Size`…). A entidade nunca sai pela API.
4. **Service (`service/`):** regra de negócio e `@Transactional`. Recurso de outro usuário → `ResourceNotFoundException` (404).
5. **Controller (`controller/`):** só HTTP. Documente com `@Operation` para aparecer no Swagger.
6. **Testes:** unitário do service (Mockito) + integração da rota (`extends IntegrationTest`), incluindo
   o caso "outro usuário não enxerga".

O `ArchitectureTest` reprova o build se um controller usar repository direto, se um controller expuser
entidade, se um service conhecer controller, se um repository for usado fora da camada de negócio, se
um controller não terminar em `Controller`, se uma classe estiver na pasta de outra camada ou se houver
injeção em campo.

## Testes

| Comando | O que roda |
|---|---|
| `./mvnw test` | Unitários (`*Test`), sem banco |
| `./mvnw verify` | Unitários + integração (`*IT`, Testcontainers) + JaCoCo (≥ 90% de linhas) + Checkstyle |
| `./mvnw verify -Pquality` | Tudo acima + SpotBugs + OWASP dependency-check |
| `./mvnw verify -Pquality -Ddependency-check.skip=true` | Sem o dependency-check (não precisa de chave da NVD) |

Os `*IT` precisam de Docker: sobem um `postgres:17` descartável, então **não** dependem do banco de
desenvolvimento. O relatório de cobertura fica em `target/site/jacoco/index.html`.

## Convenções

- Injeção **somente por construtor** (Lombok `@RequiredArgsConstructor`).
- Datas e horas via `Clock` injetado, nunca `Instant.now()` direto (testável).
- Enums persistidos com valor em minúsculas (`in_progress`) via `DbEnum` + `DbEnumConverter`.
- Mensagens de erro para o cliente nunca incluem detalhes internos; detalhes vão só para o log.
- Segredos só por variável de ambiente. Nada de valor padrão para segredo em `application.yaml`.
