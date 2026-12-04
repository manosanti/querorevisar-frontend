#!/usr/bin/env bash
# Stores the two Mercado Pago production keys in Secret Manager. Run it in Cloud Shell.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-querorevisar-app}"
PANEL=https://www.mercadopago.com.br/developers/panel/app/672594239844399
store() { # store SECRET VALUE
  printf '%s' "$2" | gcloud secrets versions add "$1" --project="$PROJECT_ID" --data-file=- >/dev/null
  echo "   OK, salva."
}
ask() { # the pasted value stays hidden and goes to $KEY
  read -rsp "   Cole aqui e dê Enter (nada aparece na tela, é assim mesmo): " KEY
  echo
  KEY="${KEY//[[:space:]]/}"
}

if ! gcloud secrets describe qr-prod-mp-access-token --project="$PROJECT_ID" >/dev/null 2>&1; then
  echo "O Cloud Shell está na conta $(gcloud config get-value account 2>/dev/null), que não tem acesso ao projeto."
  echo "Abra por este link e rode o comando de novo:"
  echo "   https://shell.cloud.google.com/?authuser=contato.querorevisar@gmail.com&project=$PROJECT_ID&show=terminal"
  exit 1
fi

echo
echo "CHAVE 1 de 2: Access Token de produção"
echo "   Abra: $PANEL/credentials/production"
echo "   Copie o campo \"Access Token\"."
while true; do
  ask
  ACCOUNT=$(printf 'header = "Authorization: Bearer %s"\n' "$KEY" | curl -sS -K - https://api.mercadopago.com/users/me || true)
  if [[ "$KEY" != APP_USR-* || "$ACCOUNT" != *'"id"'* ]]; then
    echo "   Essa não é a chave certa. Ela começa com APP_USR- e fica no campo \"Access Token\", não em \"Public Key\"."
  elif [[ "$ACCOUNT" == *test_user* ]]; then
    echo "   Essa é de uma conta de teste. Copie a de produção."
  else
    break
  fi
done
store qr-prod-mp-access-token "$KEY"

echo
echo "CHAVE 2 de 2: assinatura secreta"
echo "   Abra: $PANEL/webhooks"
echo "   Clique em \"Configurar notificações\", depois na aba \"Modo de produção\"."
echo "   Desça até \"Assinatura secreta\" e copie."
while true; do
  ask
  [[ "$KEY" =~ ^[A-Za-z0-9]{32,}$ ]] && break
  echo "   Essa não é a chave certa. Ela é uma sequência longa, só de letras e números."
done
store qr-prod-mp-webhook-secret "$KEY"

echo
echo "Pronto! Pode fechar."
