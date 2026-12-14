# Arquitetura

O RITMO é um sistema cliente e servidor: o front (React, em `apps/web`) conversa por HTTP com a API
(Spring Boot, em `Api-Ritmo`), que guarda tudo no PostgreSQL.

```
React (View) ──HTTP/JSON──► Controller ──► Service ──► Repository ──► PostgreSQL
```

A API é **um só programa** (monólito), em **MVC com camadas**, organizado **por assunto** e, dentro de
cada assunto, **por camada**. A "View" do MVC é o React; a API só devolve dados.

## Como ler as pastas

A primeira pasta diz **sobre o que** é o código. A segunda diz **que papel** ele tem.

```
br.com.pietroalves.dev.ritmo
├─ goal/                  ← o assunto
│  ├─ controller/         recebe o pedido HTTP e devolve a resposta
│  ├─ service/            as regras de negócio e a transação
│  ├─ repository/         a única camada que fala com o banco
│  ├─ model/              entidades (tabelas), enums e regras que só dependem delas
│  └─ dto/                o que entra e sai da API (records)
├─ habit/  task/  day/ …  o mesmo desenho
```

Algumas pastas só aparecem onde são necessárias:

| Pasta | Para quê | Onde |
|---|---|---|
| `client/` | falar com um serviço externo (interface e adaptador) | `google`, `github` |
| `config/` | propriedades e beans do assunto | `google`, `github` |
| `exception/` | erros próprios do assunto | `google`, `github` |
| `event/` | avisos que outros assuntos escutam | `user` |

## Os assuntos

| Pasta | O que é |
|---|---|
| `auth`, `user`, `area` | conta, sessão, preferências e áreas da vida |
| `task`, `project`, `agenda`, `day` | execução: quadro, projetos, compromissos e Meu Dia |
| `habit`, `goal` | hábitos e objetivos |
| `note`, `shortcut`, `performance` | post-its, atalhos e os números da semana e do mês |
| `google`, `github` | integrações opcionais, só de leitura |

Quatro pastas são **infraestrutura**: servem a todos os assuntos e não têm camadas.

| Pasta | O que é |
|---|---|
| `security` | JWT, filtros, limite de requisições, cabeçalhos |
| `crypto` | cifragem de tokens e peças do OAuth |
| `config` | configuração geral |
| `common` | exceções, paginação e tratamento de erros |

## Um pedido do começo ao fim

Ao salvar um objetivo novo:

1. A tela envia `POST /api/v1/goals`.
2. `goal/controller/GoalController` valida o que chegou (`goal/dto/GoalRequest`).
3. `goal/service/GoalService` aplica as regras: limite por conta, e os hábitos ligados são seus.
4. `goal/repository/GoalRepository` grava a entidade `goal/model/Goal`.
5. O controller devolve um `goal/dto/GoalResponse`. A entidade nunca sai pela API.

## Regras cobradas por teste

O `ArchitectureTest` (ArchUnit) quebra o build se:

- um controller usar um repository ou expuser uma entidade;
- um service depender de um controller;
- um repository for usado fora da camada de negócio;
- um controller, service, repository, entidade, request ou response estiver na pasta errada;
- houver injeção em campo com `@Autowired`.

## O que esta arquitetura não é

Não é hexagonal nem Clean Architecture: os services usam os repositórios do Spring Data direto, e as
entidades são classes JPA. Os assuntos também não são isolados: `GoalService`, por exemplo, usa os
repositórios de hábitos e de tarefas, e nenhum teste impede isso.
