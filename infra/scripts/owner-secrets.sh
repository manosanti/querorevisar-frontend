#!/usr/bin/env bash
# Stores what only the owner has: seller data, Mercado Pago and Sentry keys. Values go to GitHub and Secret Manager.
# Run it in Cloud Shell. Every question can be skipped with Enter and answered in a later run.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-querorevisar-app}"
REPO=manosanti/querorevisar-frontend

fail() {
  echo "ERRO: $*" >&2
  exit 1
}
ask() { # ask VARIABLE "question" (hidden)
  local answer
  read -rsp "$2 (Enter pula): " answer
  echo
  printf -v "$1" '%s' "$answer"
}
github_secret() { # github_secret NAME VALUE
  printf '%s' "$2" | gh secret set "$1" --repo "$REPO" >/dev/null
  echo "    ok $1"
}
github_variable() { # github_variable NAME VALUE
  gh variable set "$1" --repo "$REPO" --body "$2" >/dev/null
  echo "    ok $1"
}
google_secret() { # google_secret NAME VALUE
  printf '%s' "$2" | gcloud secrets versions add "$1" --project="$PROJECT_ID" --data-file=- >/dev/null
  echo "    ok $1"
}
mercadopago_token() { # mercadopago_token SECRET "question"
  local token code
  while true; do
    ask token "$2"
    [ -n "$token" ] || return 0
    code=$(printf 'header = "Authorization: Bearer %s"\n' "$token" |
      curl -sS -K - -o /dev/null -w '%{http_code}' https://api.mercadopago.com/users/me)
    [ "$code" = 200 ] && break
    echo "    o Mercado Pago recusou essa chave ($code). Copie o Access Token (não a Public Key) e tente de novo."
  done
  google_secret "$1" "$token"
}
plain_secret() { # plain_secret google|github NAME "question" [required prefix]
  local value
  while true; do
    ask value "$3"
    [ -n "$value" ] || return 0
    [[ "$value" == "${4:-}"* ]] && break
    echo "    esse valor deveria começar com ${4}. Tente de novo."
  done
  "$1_secret" "$2" "$value"
}

gh auth status --hostname github.com >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web
[ "$(gh api "repos/$REPO" --jq .permissions.admin)" = true ] ||
  fail "a conta do GitHub logada aqui não é dona do repositório. Rode 'gh auth logout', entre com manosanti e repita."

echo "Nada do que você digitar aparece na tela."
echo
echo "== 1/3 Seus dados de vendedor (a lei pede que apareçam no site)"
ask NAME "Nome completo"
[ -z "$NAME" ] || github_variable SELLER_NAME "$NAME"
while true; do
  ask DOCUMENT "CPF"
  [ -n "$DOCUMENT" ] || break
  if [[ "${DOCUMENT//[^0-9]/}" =~ ^[0-9]{11}$ ]]; then
    github_secret SELLER_DOCUMENT "$DOCUMENT"
    break
  fi
  echo "    o CPF tem 11 números. Tente de novo."
done
ask ADDRESS "Endereço (pode ser comercial)"
[ -z "$ADDRESS" ] || github_secret SELLER_ADDRESS "$ADDRESS"

echo
echo "== 2/3 Mercado Pago"
mercadopago_token qr-dev-mp-access-token "Access Token de TESTE"
plain_secret google qr-dev-mp-webhook-secret "Assinatura secreta do webhook de TESTE"
mercadopago_token qr-prod-mp-access-token "Access Token de PRODUÇÃO"
plain_secret google qr-prod-mp-webhook-secret "Assinatura secreta do webhook de PRODUÇÃO"

echo
echo "== 3/3 Sentry"
plain_secret github SENTRY_DSN_WEB "DSN do projeto querorevisar-web" https://
plain_secret google qr-sentry-api "DSN do projeto querorevisar-api" https://
plain_secret github SENTRY_AUTH_TOKEN "Token da organização" sntrys_

echo
echo "Pronto. Pode rodar de novo quando quiser: o que for pulado continua como está."
