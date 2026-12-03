#!/usr/bin/env bash
# Stores the connection of one Supabase project in Secret Manager (API) and in the GitHub secrets (deploys, backup).
# Run it in Cloud Shell: supabase-secrets.sh prod|dev. The hidden prompts are never printed nor kept in the history.
set -euo pipefail

TARGET="${1:-}"
case "$TARGET" in
  prod) REF=balpzflnppznnwtkdgiv ;;
  dev) REF=ldfmadfpdhwpxvhrggin ;;
  *)
    echo "Uso: supabase-secrets.sh prod|dev" >&2
    exit 1
    ;;
esac
PREFIX="${TARGET^^}"
PROJECT_ID="${PROJECT_ID:-querorevisar-app}"
REPO=manosanti/querorevisar-frontend
DB_USER="postgres.$REF"

fail() {
  echo "ERRO: $*" >&2
  exit 1
}
ask_hidden() { # ask_hidden VARIABLE "question"
  local answer
  read -rsp "$2: " answer
  echo
  printf -v "$1" '%s' "$answer"
}

echo "Supabase $TARGET ($REF). Nada do que for digitado nas perguntas escondidas aparece na tela."
echo
read -rp "1/4 Linha do Session pooler (Connect > Direct, com [YOUR-PASSWORD]): " LINE
HOST=$(grep -oE '[a-z0-9-]+\.pooler\.supabase\.com' <<<"$LINE" | head -n 1 || true)
[ -n "$HOST" ] || fail "não achei o endereço *.pooler.supabase.com nessa linha. Escolha Session pooler."
[[ "$LINE" == *"$REF"* ]] || fail "essa linha é de outro projeto (esperado: $REF)."

ask_hidden DB_PASSWORD "2/4 Senha do banco"
[ -n "$DB_PASSWORD" ] || fail "a senha do banco é obrigatória."
case "$DB_PASSWORD" in
  *[\"\$\`\\]*) fail "a senha tem aspas, \$, crase ou barra invertida, que quebram o deploy. Gere outra no Supabase (Database > Settings)." ;;
esac
if command -v psql >/dev/null; then
  PGPASSWORD="$DB_PASSWORD" psql "host=$HOST port=5432 user=$DB_USER dbname=postgres sslmode=require connect_timeout=15" \
    -Atqc 'select 1' >/dev/null || fail "o banco recusou a conexão. Nada foi gravado."
  echo "    banco respondeu: senha certa"
fi

ask_hidden SECRET_KEY "3/4 Chave secreta (API Keys, começa com sb_secret_)"
[[ "$SECRET_KEY" == sb_secret_* ]] || fail "a chave secreta começa com sb_secret_."
read -rp "4/4 Chave publishable (API Keys, começa com sb_publishable_): " PUBLISHABLE_KEY
[[ "$PUBLISHABLE_KEY" == sb_publishable_* ]] || fail "a chave publishable começa com sb_publishable_."

ENCODED=$(printf '%s' "$DB_PASSWORD" | jq -sRr @uri)
POOLED_URL="postgresql://$DB_USER:$ENCODED@$HOST:6543/postgres"
DIRECT_URL="postgresql://$DB_USER:$ENCODED@$HOST:5432/postgres"

echo
echo "== Google Cloud ($PROJECT_ID)"
store() { # store SECRET VALUE
  printf '%s' "$2" | gcloud secrets versions add "$1" --project="$PROJECT_ID" --data-file=- >/dev/null
  echo "ok $1"
}
store "qr-$TARGET-database-url" "$POOLED_URL"
store "qr-$TARGET-database-direct-url" "$DIRECT_URL"
store "qr-$TARGET-supabase-service-role" "$SECRET_KEY"

echo
echo "== GitHub ($REPO)"
command -v gh >/dev/null || fail "o gh não está instalado aqui. O Google Cloud já foi gravado; faltam os segredos $PREFIX""_* do GitHub."
gh auth status --hostname github.com >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web
[ "$(gh api "repos/$REPO" --jq .permissions.admin)" = true ] ||
  fail "a conta do GitHub logada aqui não é dona do repositório. Rode 'gh auth logout', entre com manosanti e repita."
secret() { # secret NAME VALUE
  printf '%s' "$2" | gh secret set "$1" --repo "$REPO" >/dev/null
  echo "ok $1"
}
secret "${PREFIX}_DATABASE_JDBC_URL" "jdbc:postgresql://$HOST:5432/postgres"
secret "${PREFIX}_DATABASE_USER" "$DB_USER"
secret "${PREFIX}_DATABASE_PASSWORD" "$DB_PASSWORD"
secret "${PREFIX}_SUPABASE_ANON_KEY" "$PUBLISHABLE_KEY"
if [ "$TARGET" = prod ]; then secret PROD_DATABASE_DIRECT_URL "$DIRECT_URL"; fi # backup.yml
gh variable set "${PREFIX}_SUPABASE_URL" --repo "$REPO" --body "https://$REF.supabase.co" >/dev/null
echo "ok ${PREFIX}_SUPABASE_URL"

echo
echo "Pronto. Depois de gravar prod e dev, rode 'gh auth logout' para não deixar o GitHub logado no Cloud Shell."
