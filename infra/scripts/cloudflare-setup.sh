#!/usr/bin/env bash
# Creates the Cloudflare Pages projects and stores the deploy token, the R2 backup keys and the backup key in GitHub.
# Run it in Cloud Shell. Every question can be skipped with Enter and answered in a later run.
set -euo pipefail

REPO=manosanti/querorevisar-frontend
BUCKET=querorevisar-backups
KEY_FILE="$HOME/querorevisar-backup.key"

fail() {
  echo "ERRO: $*" >&2
  exit 1
}
ask_hidden() { # ask_hidden VARIABLE "question"
  local answer
  read -rsp "$2 (Enter pula): " answer
  echo
  printf -v "$1" '%s' "$answer"
}
secret() { # secret NAME VALUE [gh flags]
  printf '%s' "$2" | gh secret set "$1" --repo "$REPO" "${@:3}" >/dev/null
  echo "ok $1"
}

gh auth status --hostname github.com >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web
[ "$(gh api "repos/$REPO" --jq .permissions.admin)" = true ] ||
  fail "a conta do GitHub logada aqui não é dona do repositório. Rode 'gh auth logout', entre com manosanti e repita."
ACCOUNT_ID=$(gh api "repos/$REPO/actions/variables/CLOUDFLARE_ACCOUNT_ID" --jq .value)

echo
echo "== 1/3 Cloudflare Pages"
ask_hidden TOKEN "Token da API (Account > Cloudflare Pages > Edit)"
if [ -n "$TOKEN" ]; then
  pages() { # pages METHOD PATH [JSON]; the token goes through stdin, never in the process list
    local args=(-sS -X "$1" "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/pages/projects$2")
    [ -z "${3:-}" ] || args+=(-H 'Content-Type: application/json' --data "$3")
    printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -K - "${args[@]}"
  }
  succeeded() { grep -qE '"success": ?true' <<<"$1"; }
  succeeded "$(pages GET '')" || fail "a Cloudflare recusou o token. Confira a permissão Account > Cloudflare Pages > Edit."
  for name in querorevisar-app querorevisar-site; do
    PROJECT=$(pages GET "/$name")
    succeeded "$PROJECT" || PROJECT=$(pages POST '' "{\"name\":\"$name\",\"production_branch\":\"production\"}")
    succeeded "$PROJECT" || fail "não consegui criar o projeto $name: $PROJECT"
    grep -qE '"production_branch": ?"production"' <<<"$PROJECT" || fail "$name existe com outra branch de produção."
    grep -qE "\"subdomain\": ?\"$name\.pages\.dev\"" <<<"$PROJECT" ||
      echo "AVISO: $name ganhou outro endereço: $(grep -oE '[a-z0-9-]+\.pages\.dev' <<<"$PROJECT" | head -n 1)"
    echo "ok projeto $name"
  done
  secret CLOUDFLARE_API_TOKEN "$TOKEN"
fi

echo
echo "== 2/3 R2 (backup)"
ask_hidden R2_ID "Access Key ID do R2"
if [ -n "$R2_ID" ]; then
  ask_hidden R2_SECRET "Secret Access Key do R2"
  ENDPOINT="https://$ACCOUNT_ID.r2.cloudflarestorage.com"
  CODE=$(printf 'user = "%s:%s"\n' "$R2_ID" "$R2_SECRET" |
    curl -sS -K - --aws-sigv4 aws:amz:auto:s3 -o /dev/null -w '%{http_code}' "$ENDPOINT/$BUCKET")
  [ "$CODE" = 200 ] || fail "o R2 respondeu $CODE. Confira as chaves e se o bucket $BUCKET existe."
  secret R2_ACCESS_KEY_ID "$R2_ID"
  secret R2_SECRET_ACCESS_KEY "$R2_SECRET"
  gh variable set R2_ENDPOINT --repo "$REPO" --body "$ENDPOINT" >/dev/null
  echo "ok R2_ENDPOINT"
fi

echo
echo "== 3/3 Chave que cifra o backup"
# A second key would leave the old backups unreadable, so an existing one is never replaced.
if [ ! -f "$KEY_FILE" ] && gh secret list --repo "$REPO" | grep -q '^BACKUP_AGE_PUBLIC_KEY'; then
  echo "já existe, nada a fazer"
else
  command -v age-keygen >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq age; } >/dev/null
  [ -f "$KEY_FILE" ] || (umask 077 && age-keygen -o "$KEY_FILE" 2>/dev/null)
  secret BACKUP_AGE_PUBLIC_KEY "$(age-keygen -y "$KEY_FILE")"
  secret BACKUP_AGE_PRIVATE_KEY "$(cat "$KEY_FILE")" --env restore-drill
  echo
  echo "GUARDE A CHAVE: sem ela o backup não abre. Baixe com o comando abaixo e ponha no gerenciador de senhas."
  echo "  cloudshell download $KEY_FILE"
  echo "Depois de guardar, apague daqui:  rm $KEY_FILE"
fi

echo
echo "Pronto. Para sair do GitHub neste terminal: gh auth logout"
