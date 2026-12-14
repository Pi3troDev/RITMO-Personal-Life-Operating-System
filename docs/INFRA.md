# Infraestrutura na AWS

> **Situação: planejado.** Nada disto está publicado. Hoje o sistema roda com `docker compose`
> na própria máquina (veja o [README](../README.md#como-rodar)). Este documento é o desenho do que
> vai ser montado, na ordem descrita no final.

## Desenho

```mermaid
flowchart LR
    nav([Navegador])
    caixa([Caixa de entrada])

    subgraph aws["AWS (us-east-2)"]
        ec2["EC2<br/>Nginx + React<br/>API Java"]
        rds[("RDS<br/>PostgreSQL")]
        s3[("S3 privado<br/>fotos")]
        eventos["SQS<br/>ritmo-eventos"]
        erros["SQS<br/>fila de erros"]
        lambda["Lambda<br/>envio de e-mail"]
        ses["SES"]
        relogio["EventBridge Scheduler"]
        agendadas["SQS<br/>ritmo-agendadas"]
    end

    nav -->|HTTPS| ec2
    ec2 --> rds
    ec2 --> s3
    ec2 -->|publica o recado| eventos
    eventos -->|gatilho| lambda
    eventos -.->|falhou várias vezes| erros
    lambda --> ses
    ses -->|e-mail| caixa
    relogio -->|uma vez por dia| agendadas
    agendadas -->|a API lê| ec2
```

## Peças

| Serviço | Papel no RITMO | No computador de desenvolvimento |
|---|---|---|
| **EC2** | Máquina virtual com o front (Nginx) e a API Java, em contêineres | `docker compose` |
| **RDS** | PostgreSQL 17 gerenciado | contêiner `postgres` |
| **S3** | Arquivos enviados pelo usuário (fotos do futuro Mural dos Sonhos) | a definir |
| **SQS** | Filas entre quem pede um trabalho e quem o executa | ElasticMQ (compatível com SQS) |
| **Lambda** | Lê a fila e envia o e-mail | consumidor local |
| **SES** | Envio de e-mail | e-mail só registrado no log |
| **EventBridge Scheduler** | Relógio que dispara as tarefas diárias | `@Scheduled` |

## Fluxos

### Cadastro de conta

1. A API grava o usuário e, na mesma transação, o recado "conta criada".
2. O recado vai para a fila `ritmo-eventos`. A resposta ao navegador não espera o e-mail.
3. A Lambda recebe o recado e envia, pelo SES, o e-mail com o **link de confirmação**.
4. O usuário clica no link e a API marca o e-mail como confirmado.

O link leva um código aleatório, de uso único e com prazo de validade. No banco fica apenas o
*hash* dele, como já acontece com o *refresh token*.

A confirmação evita que alguém crie uma conta com o e-mail de outra pessoa.

### Relatório mensal

1. Uma vez por dia o Scheduler coloca um recado na fila `ritmo-agendadas`.
2. A API lê o recado, encontra quem completou mais um mês de conta e calcula os números.
3. Para cada pessoa, publica na fila `ritmo-eventos` um recado já com os números.
4. A Lambda monta e envia o e-mail.

A Lambda não acessa o banco: tudo o que ela precisa vai no recado. Assim o banco fica acessível
só pela API.

## Cuidados com a fila

| Situação | Como tratar |
|---|---|
| O mesmo recado pode chegar **mais de uma vez** | Cada recado tem um identificador; antes de enviar, a Lambda confere se ele já foi enviado |
| O envio falha sempre | Depois de algumas tentativas o recado vai para a **fila de erros**, com alarme |
| Um recado do lote falha | A Lambda devolve só o que falhou (`ReportBatchItemFailures`) |
| A conta é criada, mas a publicação na fila falha | O recado fica numa tabela do banco (*outbox*) até ser publicado |
| A Lambda ainda está processando e o recado reaparece | Tempo de invisibilidade da fila com pelo menos 6 vezes o tempo limite da função |

## Segurança

- Só as portas 80 e 443 ficam abertas para a internet; a 80 apenas redireciona para HTTPS.
- O RDS não tem acesso público: aceita conexão somente da EC2.
- O bucket S3 é privado. O acesso é por link temporário, gerado pela API para o dono do arquivo.
- EC2 e Lambda usam **funções do IAM** (*roles*), sem chaves de acesso gravadas em arquivo.
  Cada uma recebe só o que precisa.
- Segredos (senha do banco, chave do JWT) ficam fora do repositório.
- HTTPS exige um domínio próprio, com `RITMO_COOKIE_SECURE=true`.
- O SES começa em modo de teste (*sandbox*): só envia para endereços confirmados. A liberação é
  pedida depois de registrar o domínio.

## Backup

| Camada | O que faz |
|---|---|
| Backup automático do RDS | Permite voltar o banco a um momento anterior, dentro do período guardado |
| *Snapshot* manual | Cópia feita antes de uma mudança grande |
| `pg_dump` baixado para fora da AWS | Sobrevive mesmo se o projeto na AWS for encerrado |

Uma cópia só vale depois de testada: restaurar de tempos em tempos faz parte do backup.
O período máximo guardado pode ser menor no plano gratuito; conferir ao criar o banco.

## Custo estimado por mês

| Item | US$ (aproximado) |
|---|---|
| EC2 `t3.small` e disco | 17 |
| RDS `db.t4g.micro` com 20 GB | 14 |
| Endereço IPv4 público | 4 |
| SQS, Lambda, S3 e SES no volume de uso pessoal | menos de 1 |
| **Total** | **cerca de 35** |

É uma estimativa. Antes de criar, conferir na
[calculadora de preços da AWS](https://calculator.aws) e manter um orçamento com alerta.

## Ordem de montagem

1. Fila e Lambda de teste, pelo console, para aprender.
2. No código: publicação na fila, *outbox* e consumidor local com ElasticMQ, com testes.
3. SES: e-mail de confirmação de conta.
4. Relatório mensal.
5. S3 para as fotos.
6. RDS e EC2, por último, porque são os que cobram por hora ligada.

## Mudando para uma VPS

O sistema já roda em contêineres, então pode ir para uma VPS (Hostinger, por exemplo). Para isso, o
código fala com fila, arquivos e e-mail por interfaces, e cada fornecedor fica numa implementação.

| Na AWS | Na VPS |
|---|---|
| EC2 | a própria VPS, com `docker compose` |
| RDS | PostgreSQL em contêiner; os dados vão com `pg_dump` e `pg_restore` |
| S3 | armazenamento compatível com S3 |
| SQS | ElasticMQ, o mesmo do desenvolvimento |
| Lambda | consumidor dentro da própria API |
| SES | outro provedor de e-mail |
| EventBridge Scheduler | `@Scheduled` |

O que continuar na AWS só funciona enquanto o projeto lá estiver ativo. O plano gratuito tem prazo
e créditos; para manter algum serviço depois disso, é preciso passar para o plano pago.
