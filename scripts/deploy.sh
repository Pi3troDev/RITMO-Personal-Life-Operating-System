#!/usr/bin/env bash
# Atualiza o RITMO na EC2: baixa o código novo da main e recria os contêineres.
#
#   ./scripts/deploy.sh            atualiza (pergunta antes se houver migração nova do banco)
#   ./scripts/deploy.sh --yes      não pergunta (use depois de tirar o snapshot do RDS)
#   ./scripts/deploy.sh --force    reconstrói mesmo sem código novo (ex.: depois de mudar o .env)
#
# Roda DENTRO da EC2 (pelo Session Manager). Não mexe na AWS: só no que está na máquina.
# Guia: docs/DEPLOY.md

# -e: para no primeiro erro. -u: variável não definida é erro. pipefail: erro dentro de um "|" também conta.
set -euo pipefail

# Vai para a raiz do projeto, não importa de onde o script foi chamado.
cd "$(dirname "$0")/.."

COMPOSE=(docker compose -f docker-compose.prod.yml)
MIGRATIONS_DIR="Api-Ritmo/src/main/resources/db/migration"
ASSUME_YES=false
FORCE=false

for arg in "$@"; do
  case "$arg" in
    --yes) ASSUME_YES=true ;;
    --force) FORCE=true ;;
    -h | --help)
      sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Opção desconhecida: $arg (use --yes, --force ou --help)" >&2
      exit 1
      ;;
  esac
done

falha() {
  echo "ERRO: $1" >&2
  exit 1
}

echo "== 1/4 Conferindo o ambiente"
[ -f .env ] || falha "não existe o arquivo .env. Crie-o como no guia (docs/DEPLOY.md, aula 6)."
# O .env tem senhas: só o dono pode ler. Se estiver aberto demais, corrige e avisa.
if [ "$(stat -c %a .env)" != "600" ]; then
  chmod 600 .env
  echo "Aviso: as permissões do .env foram ajustadas para 600."
fi
docker info > /dev/null 2>&1 || falha "o Docker não respondeu. Feche e abra a sessão do terminal (grupo docker) ou veja: sudo systemctl status docker"
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || falha "a máquina não está na branch main (git checkout main)."
git diff --quiet && git diff --cached --quiet || falha "há alterações locais em arquivos do projeto. Veja com: git status"

echo "== 2/4 Baixando o código novo (git pull)"
ANTES=$(git rev-parse HEAD)
git pull --ff-only
DEPOIS=$(git rev-parse HEAD)

if [ "$ANTES" = "$DEPOIS" ] && [ "$FORCE" = false ]; then
  echo "Nada novo na main ($(git rev-parse --short HEAD)). Nada a fazer. Use --force para reconstruir mesmo assim."
  exit 0
fi

if [ "$ANTES" != "$DEPOIS" ]; then
  echo "Atualizado: $(git rev-parse --short "$ANTES") -> $(git rev-parse --short "$DEPOIS")"
  git --no-pager log --oneline "$ANTES..$DEPOIS"

  # Migração do banco não tem volta: avisa antes de aplicar.
  NOVAS=$(git diff --name-only --diff-filter=A "$ANTES" "$DEPOIS" -- "$MIGRATIONS_DIR" || true)
  if [ -n "$NOVAS" ]; then
    echo
    echo "ATENÇÃO: há migrações novas do banco (rodam sozinhas quando a API subir e não têm volta):"
    echo "$NOVAS" | sed 's/^/  - /'
    echo "Antes de seguir, tire um snapshot do RDS (console: RDS > o banco > Ações > Tirar snapshot)."
    if [ "$ASSUME_YES" = false ]; then
      read -r -p "Já tirou o snapshot e quer continuar? (s/N) " resposta
      case "$resposta" in
        s | S | sim | SIM) ;;
        *)
          echo "Cancelado. O código novo já foi baixado, mas os contêineres NÃO foram trocados."
          echo "Para voltar a este ponto depois do snapshot: ./scripts/deploy.sh --force"
          exit 1
          ;;
      esac
    fi
  fi
fi

echo "== 3/4 Construindo e recriando os contêineres (a API fica fora do ar por cerca de um minuto)"
"${COMPOSE[@]}" up -d --build

echo "== 4/4 Esperando a API ficar saudável"
API_ID=$("${COMPOSE[@]}" ps -q api)
STATUS="starting"
for _ in $(seq 1 30); do
  STATUS=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}sem-healthcheck{{end}}' "$API_ID" 2> /dev/null || echo "indisponivel")
  [ "$STATUS" = "healthy" ] && break
  sleep 5
done

echo
"${COMPOSE[@]}" ps

if [ "$STATUS" != "healthy" ]; then
  echo
  echo "A API NÃO ficou saudável em 2 minutos e meio (estado: $STATUS). Últimas linhas do log:" >&2
  "${COMPOSE[@]}" logs api --tail 40 | cut -c1-220 >&2
  echo >&2
  echo "Para voltar à versão anterior:" >&2
  echo "  git checkout $(git rev-parse --short "$ANTES") && ${COMPOSE[*]} up -d --build" >&2
  echo "  (depois, para voltar a acompanhar a main: git checkout main)" >&2
  exit 1
fi

echo
echo "Pronto. RITMO atualizado na versão $(git rev-parse --short HEAD)."
