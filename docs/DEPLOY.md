# Hospedar o RITMO na AWS (EC2 + RDS)

Guia para colocar o sistema no ar, feito **à mão, pelo console da AWS**, para aprender o que cada peça faz.
Os nomes dos botões podem mudar um pouco; o que vale é a ideia de cada passo.

> **Situação:** testado e funcionando (EC2 + RDS, em 15/12/2026). Sem domínio ainda, então **só com dados de
> teste** (veja "Regras do começo"). Uma versão em PDF, com os conceitos e os erros que apareceram, está em
> [`DEPLOY-AWS-passo-a-passo.pdf`](DEPLOY-AWS-passo-a-passo.pdf).
> O desenho final, com filas, S3 e e-mail, está em [`INFRA.md`](INFRA.md).

## O que vamos montar

```mermaid
flowchart LR
    voce([Você]) -->|HTTP, só do seu IP| ec2
    subgraph vpc["VPC padrão (us-east-2)"]
        ec2["EC2 t3.small<br/>Nginx + React<br/>API Java<br/>(Docker)"]
        rds[("RDS PostgreSQL 17<br/>sem acesso público")]
    end
    ec2 -->|5432, cifrado| rds
```

| Peça | Para que serve | Custo aproximado/mês |
|---|---|---|
| EC2 `t3.small` + disco de 20 GB | A máquina que roda o front e a API | US$ 17 |
| RDS `db.t4g.micro` + 20 GB | O banco gerenciado, com backup automático | US$ 14 |
| Endereço IPv4 público | O endereço da máquina na internet | US$ 4 |

Valores aproximados (veja o [`INFRA.md`](INFRA.md)). Confira na calculadora da AWS e nos tipos que o seu plano
permite; o console mostra quais estão liberados.

## Regras do começo

1. **Só dados de teste.** Sem domínio não há HTTPS, e o cookie de sessão precisa de HTTPS para valer em produção.
2. **Nada de porta aberta para o mundo.** O firewall libera a porta 80 **só para o seu IP**.
3. **Nada de chave SSH.** O acesso à máquina é pelo *Session Manager* (pelo navegador), sem a porta 22.
4. **Segredos nunca vão para o Git, nem para o chat.** Eles ficam no arquivo `.env` da máquina, com `chmod 600`.
5. **O banco não é público.** Só a EC2 consegue falar com ele.

---

## Aula 1: trava de custo

Antes de criar qualquer coisa, um alerta que avisa se o gasto passar do planejado.

1. No console, abra **Billing and Cost Management** → **Budgets** → **Create budget**.
2. Escolha **Monthly cost budget**, valor **US$ 30**, e o seu e-mail para os avisos (em 80% e 100%).
3. Em **AWS Settings** → **Billing**, confira o saldo de créditos e se há *spend limit* (limite que pausa o projeto).

**Por que:** serviço ligado cobra por hora, mesmo sem uso. O alerta é a rede de segurança.

## Aula 2: os dois firewalls (*security groups*)

Um *security group* é um firewall de uma máquina ou banco. Criamos um para cada.

No console: **EC2** → **Security Groups** → **Create security group**, na **VPC padrão**.

| Nome | Regra de entrada (*inbound*) | Por quê |
|---|---|---|
| `ritmo-web-sg` | **HTTP**, porta 80, origem **My IP** | Só você acessa o sistema. Sem SSH. |
| `ritmo-db-sg` | **PostgreSQL**, porta 5432, origem **o grupo `ritmo-web-sg`** | O banco só aceita quem está no grupo da EC2 |

Deixe as regras de saída (*outbound*) como estão.

**Atenção:** seu IP de casa pode mudar. Se um dia o sistema "sumir", volte aqui e atualize o *My IP*.

## Aula 3: o banco (RDS)

**RDS** → **Create database** → **Standard create**.

| Campo | Valor | Por quê |
|---|---|---|
| Engine | PostgreSQL, versão **17** | Igual ao desenvolvimento |
| Template | O mais barato que o plano permitir (*Free tier* / *Dev/Test*) | Sem alta disponibilidade |
| DB instance identifier | `ritmo-db` | |
| Master username | `ritmo_admin` | Evite o `postgres`, que todo mundo tenta |
| Master password | **Self managed**, gerada no seu gerenciador de senhas | **Não cole em nenhum chat.** |
| Instance class | `db.t4g.micro` (ou o menor liberado) | |
| Storage | gp3, 20 GB | |
| VPC | A padrão | |
| **Public access** | **No** | O banco não fica na internet |
| VPC security group | **Só** `ritmo-db-sg` (tire o `default`) | |
| Initial database name | `ritmo` | A API espera esse nome |
| Backups | Ligados, o período máximo que o plano permitir | Dá para voltar o banco no tempo |
| Encryption | Ligada (padrão) | |
| Multi-AZ | Desligado | Dobra o custo; para aprender não precisa |

Leva uns 10 minutos. Ao terminar, copie o **Endpoint** da página do banco (algo como `ritmo-db.xxxx.us-east-2.rds.amazonaws.com`).

**Alternativa:** deixar o RDS guardar a senha no *Secrets Manager* (cerca de US$ 0,40 por mês por segredo, com rotação).
Melhor prática, mas mais uma peça; fica para uma aula futura.

## Aula 4: o servidor (EC2)

### 4.1 O papel (*role*) da máquina
**IAM** → **Roles** → **Create role** → serviço **EC2** → política **`AmazonSSMManagedInstanceCore`** → nome `ritmo-ec2-role`.
É isso que permite entrar na máquina pelo navegador, sem chave.

### 4.2 A máquina
**EC2** → **Launch instance**.

| Campo | Valor | Por quê |
|---|---|---|
| Name | `ritmo-app` | |
| AMI | **Amazon Linux 2023** | |
| Instance type | `t3.small` (2 GB de memória) | A `t3.micro` (1 GB) não aguenta a API |
| Key pair | **Proceed without a key pair** | Acesso pelo Session Manager |
| Network | VPC padrão, **Auto-assign public IP: Enable** | |
| Security group | **Existente**: `ritmo-web-sg` | |
| Storage | 20 GiB **gp3**, **Encrypted** | |
| Advanced → IAM instance profile | `ritmo-ec2-role` | |
| Advanced → Metadata version | **V2 only** (token obrigatório) | Protege contra roubo de credenciais |
| Advanced → Metadata response hop limit | **2** | Necessário para o Docker |

Depois de uns minutos: selecione a instância → **Connect** → **Session Manager** → **Connect**.
Se o botão não habilitar, espere mais um pouco (o agente leva alguns minutos para se registrar).

Anote o **Public IPv4 address**.

## Aula 5: preparar a máquina

Dentro do Session Manager:

```bash
sudo dnf update -y
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker ssm-user     # depois, feche e abra a sessão
```

**Memória extra (swap):** a construção das imagens (Maven e npm) passa de 2 GB. O swap é um "disco que ajuda de memória".

```bash
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

**Docker Compose e Buildx** (o Amazon Linux não traz): baixe do repositório oficial de cada um, **na versão mais
recente da página de *releases***, e confira o *checksum* antes de instalar. Cada `sha256sum` precisa dizer `OK`;
se disser `FAILED`, pare e não instale.

```bash
C=vX.Y.Z    # versão em github.com/docker/compose/releases   (no teste: v5.8.1)
B=vX.Y.Z    # versão em github.com/docker/buildx/releases    (no teste: v0.39.1)
cd /tmp
curl -SLO https://github.com/docker/compose/releases/download/$C/docker-compose-linux-x86_64
curl -SLO https://github.com/docker/compose/releases/download/$C/docker-compose-linux-x86_64.sha256
sha256sum -c docker-compose-linux-x86_64.sha256                    # tem que dizer: OK
curl -SLO https://github.com/docker/buildx/releases/download/$B/buildx-$B.linux-amd64
curl -SLO https://github.com/docker/buildx/releases/download/$B/checksums.txt
sha256sum -c --ignore-missing checksums.txt                        # tem que dizer: OK
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo install -m 755 docker-compose-linux-x86_64 /usr/local/lib/docker/cli-plugins/docker-compose
sudo install -m 755 buildx-$B.linux-amd64 /usr/local/lib/docker/cli-plugins/docker-buildx
cd ~
docker --version && docker compose version && docker buildx version && git --version && free -h | grep Swap
```

**Dica ao colar no terminal do navegador:** cole um bloco por vez e confira se não apareceu `command not found`.
Se a linha começar com um `❯` (vem junto na cópia), apague-o antes do Enter.

## Aula 6: colocar o sistema no ar

Antes, tenha à mão: o **endpoint do RDS** (só o nome, `ritmo-db.xxxx.us-east-2.rds.amazonaws.com`, **sem** `http://`
e **sem** `/` no final), o **IPv4 público** da EC2 e a **senha do banco** (gerada com `openssl rand -hex 24`).

```bash
git clone https://github.com/Pi3troDev/RITMO-Personal-Life-Operating-System.git
cd ~/RITMO-Personal-Life-Operating-System
cp .env.production.example .env
```

O segredo do JWT é gerado dentro da máquina e gravado sem aparecer na tela:

```bash
sed -i "s|^RITMO_JWT_SECRET=.*|RITMO_JWT_SECRET=$(openssl rand -base64 48)|" .env
```

Os seus dados: o terminal **pergunta** e você responde (só o valor, sem aspas). Rode **uma linha por vez**. A senha
é invisível de propósito: cole **uma vez** e aperte Enter **uma vez**.

```bash
read -p "Endpoint do RDS: " H
read -p "IPv4 publico da EC2: " IP
read -s -p "Senha do banco: " P; echo
sed -i "s|SEU-ENDPOINT|$H|; s|^DB_USER=.*|DB_USER=ritmo_admin|" .env
sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=$P|; s|SEU-IP|$IP|g" .env
chmod 600 .env
```

Confira **sem mostrar segredos** (as saídas esperadas estão nos comentários):

```bash
ls -l .env                                   # começa com -rw-------
git status --short                           # o .env NÃO pode aparecer
grep -c '^DB_PASSWORD=.' .env                # 1
grep '^DB_URL=' .env | sed -E 's#//[^:]+#//<ENDPOINT>#'
                                             # DB_URL=jdbc:postgresql://<ENDPOINT>:5432/ritmo?sslmode=require
```

O que ficou no `.env`:
- `DB_URL`, `DB_USER`, `DB_PASSWORD`: o banco do RDS (a conexão é cifrada, `sslmode=require`).
- `RITMO_ALLOWED_ORIGINS`: `http://` + o IP público da EC2.
- `RITMO_FRONTEND_URL` e as `..._REDIRECT_URI`: **vazios**. A API só aceita `https` (ou `http` em localhost) nesses
  endereços, então com o IP ela se recusaria a iniciar. Vazio vale o padrão, e eles só importam quando as integrações
  do Google e do GitHub forem ligadas, junto com o domínio e o HTTPS.
- `RITMO_COOKIE_SECURE=false` (só porque ainda não há HTTPS).

Suba (em segundo plano, para a construção não morrer se a conexão do navegador cair):

```bash
nohup docker compose -f docker-compose.prod.yml up -d --build > ~/build.log 2>&1 &
tail -f ~/build.log          # Ctrl+C só para de olhar; a primeira vez leva uns 10 minutos
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs api --tail 100 | grep -E "Caused by|ERROR|Flyway|Started" | cut -c1-200
```

O `ps` deve mostrar `api` **healthy** e `web` **Up**. Se a API cair, o `grep` do log diz o motivo.

Abra `http://IP-DA-EC2` no navegador, **de casa** (o firewall só deixa o seu IP) e crie uma conta de teste.

**Se não abrir:** veja a seção "Problemas comuns".

## Aula 7: atualizar o sistema

Depois de um merge na `main`, entre na EC2 (Session Manager) e rode **um comando**:

```bash
cd ~/RITMO-Personal-Life-Operating-System
./scripts/deploy.sh
```

O script faz, nesta ordem, e **para no primeiro problema**:
1. **Confere o ambiente:** existe o `.env`, o Docker responde, a máquina está na `main` e não há alteração local.
2. **Baixa o código** (`git pull`, só avanço sem conflito) e mostra o que chegou. Se não há nada novo, avisa e termina.
3. **Avisa se há migração nova do banco.** Elas rodam sozinhas quando a API sobe e **não têm volta**, então o script
   pergunta se você já tirou o *snapshot* do RDS (**RDS** → o banco → **Ações** → **Tirar snapshot**). Responda `n`
   para cancelar: o código novo já foi baixado, mas os contêineres não são trocados.
4. **Reconstrói e recria** os contêineres (a API fica fora do ar por cerca de um minuto) e **espera a API ficar
   saudável**. Se não ficar, mostra o final do log e o comando para voltar à versão anterior.

Opções: `--yes` (não pergunta; use depois do *snapshot*), `--force` (reconstrói mesmo sem código novo, por exemplo
depois de mudar o `.env`) e `--help`.

**Isso não é automático.** Subir para o GitHub **não** atualiza a AWS: a máquina só muda quando você roda o script.
Atualizar sozinho a cada merge exige uma etapa a mais (publicação automática pelo GitHub Actions), nas próximas aulas.

Sem o script, o equivalente manual é `git pull` e `docker compose -f docker-compose.prod.yml up -d --build`.

## Aula 8: economizar e desmontar

- **Pausar a EC2:** *Stop instance*. O computador para de cobrar, mas disco e IPv4 continuam. O IP público **muda** ao ligar de novo.
- **Pausar o RDS:** *Stop temporarily*. A AWS religa sozinha depois de 7 dias.
- **Desmontar tudo:** apague a EC2, o RDS (com *snapshot* final se quiser guardar os dados) e os dois *security groups*. Conferir em **Billing** que nada ficou cobrando.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| A página não abre | Seu IP mudou | Atualize a origem *My IP* em `ritmo-web-sg` |
| A página abre, mas o login falha | `RITMO_ALLOWED_ORIGINS` não bate com o endereço digitado | Use exatamente `http://IP` no `.env` e reinicie |
| A API não sobe e o log fala de conexão | Firewall do banco ou endpoint errado | Confira a regra de `ritmo-db-sg` e o `DB_URL` |
| A API reinicia sozinha | Falta de memória | Confira o swap e `docker stats` |
| Log: `Driver ... claims to not accept jdbcUrl` | `DB_URL` com `http://` ou `/` sobrando no endpoint | Tire-os: `sed -i -E 's#jdbc:postgresql://https?://#jdbc:postgresql://#; s#/:5432#:5432#' .env` |
| Log: `... deve ser https (ou http em localhost)` | `RITMO_FRONTEND_URL` ou `..._REDIRECT_URI` com `http://IP` | Deixe-os vazios no `.env` e recrie: `docker compose -f docker-compose.prod.yml up -d --force-recreate` |
| `web` não inicia (`api ... unhealthy`) | O Nginx só sobe depois que a API fica saudável | Veja o log da API |
| Botão **Conectar** cinza | Nenhuma instância marcada, ou a sessão anterior ainda não liberou | Marque a caixinha da instância e atualize a página |
| Botão do Session Manager desabilitado | Falta o papel na instância | Confira o `ritmo-ec2-role` na EC2 |
| `Encerrar` na janela do terminal | Só encerra a **sessão**; a máquina continua | Reconecte pelo **Conectar** |
| `Encerrar instância` (menu **Estado da instância**) | **Apaga a máquina** e tudo que está nela | Nunca use, a não ser para desmontar. Prefira **Parar** |
| Cada colagem na senha invisível soma | O campo não mostra o que entrou | Cancele com `Ctrl+C`, apague o `.env` e refaça |

## Depois (próximas aulas)

1. **Domínio e HTTPS** (certificado automático), com `RITMO_COOKIE_SECURE=true`. Só então dados reais.
2. **Imagens no ECR e publicação automática** pelo GitHub Actions, no lugar do `git pull` na máquina.
3. **Segredos no Parameter Store ou Secrets Manager**, em vez do arquivo `.env`.
4. **Restaurar um backup de verdade**: uma cópia só vale depois de testada.
5. **S3, filas, Lambda e SES**, do desenho em [`INFRA.md`](INFRA.md).
