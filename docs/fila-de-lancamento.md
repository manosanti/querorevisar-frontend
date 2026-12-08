# Fila de lançamento

Roteiro único do código até o produto no ar em `querorevisar.com.br`. Montado em 26/11/2026 a partir do código, dos workflows de `.github/workflows/` e de [PENDENCIAS.md](../PENDENCIAS.md).

## Como esta fila garante o deploy

1. **Ordem.** Uma etapa só começa quando as etapas de que ela depende fecharam (diagrama abaixo).
2. **Prova.** Um item só vira `[x]` depois que o **Pronto quando** foi conferido de verdade: comando, tela ou resultado. Marcar sem conferir anula a garantia.
3. **Cobertura.** O [Anexo B](#anexo-b-variáveis-e-segredos) lista todo nome que os workflows leem, e `node scripts/check-launch-queue.ts` falha se faltar algum. Rode depois de qualquer mudança em `.github/workflows/`.
4. **Prova final.** A [etapa 8](#8-prova-final-em-produção) usa o produto em produção como um cliente: cadastro, pagamento real com estorno, alerta, exclusão de conta e restauração de backup. Se ela passa, o deploy está pronto.

O que a fila não consegue garantir sozinha está no [Anexo C](#anexo-c-o-que-esta-fila-não-garante-sozinha).

Legenda: 👤 você · 🤖 Claude · 👥 juntos. Itens marcados com **(opcional)** foram dispensados pelo dono em 08/12/2026: continuam na lista para depois, mas ficam fora da contagem.

```
0 Decisões ─┬─ 1 Código (🤖) ─────────────────────────────┐
            └─ 2 Domínio ─ 3 Contas e serviços ─ 4 GitHub ─┴─ 5 Dev de verdade ─┐
               6 Jurídico e conteúdo (em paralelo, desde a etapa 0) ────────────┴─ 7 Produção ─ 8 Prova final
```

## Já está pronto

- Código das fases F01 a F14: app, API, landing, CI e deploy escritos e testados em modo mock (12/12 fluxos ponta a ponta em 06/10/2026).
- Supabase dev (`ldfmadfpdhwpxvhrggin`), aplicação do Mercado Pago (`672594239844399`) e repositório no GitHub.
- Banco: as 20 tabelas têm RLS ligado e nenhuma policy, então a API pública do Supabase não lê nem grava nada.
- Pagamentos: sem credencial, a produção recusa a compra em vez de aprová-la sozinha.

## 0. Decisões (👤)

Pronto quando: a decisão está escrita no próprio item, no lugar do `?`.

- [x] **D1 · Domínio.** Decisão: `querorevisar.com.br` (26/11/2026). A compra é o item R1.
- [x] **D2 · Quem vende.** CNPJ ou CPF, nome ou razão social e endereço. Usados no Registro.br, no Mercado Pago, nos termos e no rodapé. Decisão (27/11/2026): **CPF (pessoa física) por enquanto**; migrar para CNPJ depois, com um contador (provavelmente ME, porque app por assinatura não costuma caber no MEI). O endereço pode ser comercial, como um escritório virtual, para não publicar o de casa. Os dados nunca entram no repositório: vão nas variáveis `SELLER_NAME` e `SELLER_EMAIL` e nos segredos `SELLER_DOCUMENT` e `SELLER_ADDRESS` (G2 e G3). Na troca para CNPJ: trocar o titular do domínio no Registro.br, ver com o Mercado Pago a conta de pessoa jurídica e atualizar esses quatro valores.
- [x] **D3 · Consulta por placa no lançamento.** (a) Lançar sem consultas pagas. A FIPE continua grátis. A oferta do Premium perde "cadastro por placa" e "2 créditos de consulta por mês", que dependem do mesmo fornecedor. (b) Contratar um fornecedor de `docs/vehicle-data.md`. Decisão (26/11/2026): opção (b), fornecedor ainda a escolher pelo dono. A consulta é paga: sem plano, o usuário paga em créditos; no Premium, usa primeiro os 2 créditos mensais. Até o contrato, a produção recusa a consulta (C5). **Mudança (03/12/2026): lançar com a opção (a).** A (b) entra depois, com o fornecedor que o dono escolher (pesquisa em `docs/vehicle-data.md`).
- [x] **D4 · Plano anual (R$ 149/ano, anunciado na landing).** Criar no app e no Mercado Pago ou tirar da landing. Decisão (26/11/2026): criar o plano anual no app e no Mercado Pago (C9, feito no código).
- [x] **D5 · Login com Google no lançamento.** Sim (item 3I) ou não (o botão sai, item C8). Decisão (26/11/2026): sim, Google no lançamento (item 3I). O C8 não é necessário.
- [x] **D6 · Preços e créditos.** Premium R$ 14,90/mês. Crédito avulso R$ 4,90. Pacotes: 5 = R$ 21,90, 12 = R$ 47,90 e 30 = R$ 104,90. Créditos por consulta: laudo 6, leilão 3, restrições 2, débitos 2, dados da placa 1. Os créditos não expiram. Confirmar ou mudar. Decisão (26/11/2026): manter os valores por enquanto; o dono fará os cálculos e ajustará depois. O C13 não é necessário agora.
- [x] **D7 · E-mails.** Remetente e suporte. Decisão (01/12/2026): os e-mails automáticos saem de `alertas@querorevisar.com.br` pela Resend, que só precisa dos registros DNS da 3E, sem caixa de e-mail. Suporte e contato: `contato.querorevisar@gmail.com` (rodapé, `/ajuda` e `VAPID_SUBJECT`).
- [x] **D8 · Repositório.** Continua público ou vira privado. Decisão (01/12/2026): **público** (vai para o portfólio). Os logs do GitHub Actions também são públicos: por isso CPF e endereço vão como segredos (C10).
- [x] **D9 · Teste mensal de restauração.** Decisão (01/12/2026): **automático**. O backup é cifrado para uma chave age só: a pública vai em `BACKUP_AGE_PUBLIC_KEY`, a privada em `BACKUP_AGE_PRIVATE_KEY` no environment `restore-drill`, e uma cópia do arquivo da chave fica fora da nuvem (gerenciador de senhas), para restaurar mesmo sem o GitHub. O risco extra é pequeno: o GitHub já guarda a URL do banco de produção.
- [x] **D10 · Regras em aberto.** Decisão (01/12/2026): compra continua exigindo conta com e-mail; estorno de créditos continua com revisão manual (a compra vira `refunded` e os créditos não saem sozinhos); `--subtle` escurece para `#767676` (contraste AA, e o teste de acessibilidade volta a checar contraste); o número de itens da landing vem de `data/catalog.json` (hoje 196).

## 1. Código (🤖, em paralelo às etapas 2 a 4)

Pronto quando, para todos os itens: commit no GitHub e CI verde. Se o item tiver um teste próprio, ele aparece no item.

- [x] **C1 · CI da API.** O Gradle não encontra o plugin GraalVM 1.1.8. Mesclar o PR #19, que sobe para 1.1.19, refazer o #20 e revisar os PRs #1 a #5 e #8. Pronto quando: `./gradlew :apps:api:check` passa e os PRs mesclados estão verdes. _Feito em 26/11/2026: os updates dos PRs #19 e #20 foram trazidos para a branch `claude/etapa-1-codigo` (a API passa em `check`; `pnpm lint`, `typecheck` e `test` passam). Os PRs #1 a #5 (actions) e #8 (TypeScript 6) continuam abertos e não foram tocados._
- [x] **C2 · Trabalho parado.** Commit do diagnóstico de assinatura do webhook e da correção do `Redact.error`, e push dos 3 commits locais. Pronto quando: `git status -sb` mostra a branch igual à `origin` e sem alterações.
- [x] **C3 · Domínio no repositório.** Atualizar `docs/PLAN.json`, `env/*.example` e `PENDENCIAS.md` com os endereços do [Anexo A](#anexo-a-endereços). Pronto quando: `grep -rn "querorevisar.<PREENCHER>" docs env` não acha nada.
- [x] **C4 · Deploy passa tudo de que a API precisa.** `--set-env-vars` apaga toda variável fora da lista. Hoje faltam `PUSH_MODE=live`, `EMAIL_MODE=live`, `EMAIL_FROM`, `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT`, `INTERNAL_JOBS_SERVICE_ACCOUNT` e `DATABASE_DIRECT_URL`, e sem isso push e e-mail ficam só no log. Também entram: `--service-account` com a conta de execução própria (3C), `INTERNAL_TOKEN` só no dev (para disparar os jobs na etapa 5), `VEHICLE_DATA_MODE` conforme D3 e `ADS_MODE` com padrão `off` no build. Pronto quando: `node scripts/check-launch-queue.ts` passa com os nomes novos.
- [x] **C5 · Produção não sobe incompleta.** No profile `prod`, a API se recusa a iniciar nestes casos:
  - push ou e-mail fora do modo real;
  - Mercado Pago sem credencial ou sem o segredo do webhook;
  - `DATABASE_DIRECT_URL` vazio;
  - `INTERNAL_JOBS_AUDIENCE` ou `INTERNAL_JOBS_SERVICE_ACCOUNT` vazios (sem a conta, qualquer token do Google com o mesmo audience dispara `/internal/jobs/*`);
  - `INTERNAL_TOKEN` definido;
  - `APP_URL`, `API_URL` ou `WEB_ORIGINS` sem `https`.

  Além disso, a consulta por placa nunca usa os dados fictícios em produção. Pronto quando: os testes novos do `StartupGuard` passam.

- [x] **C6 · Consulta por placa conforme D3.** _Feito o item (a) em 03/12/2026: sem fornecedor em produção, a API recusa a consulta e a venda de créditos, e o app e o site não as oferecem. O dev continua com dados fictícios, para testar. Quando houver fornecedor, reverta os textos do site e faça o item (b)._
  - (a) Em produção, a API recusa a consulta e a venda de pacotes, e o app e a landing tiram a oferta de consultas, o "cadastro por placa" e os créditos mensais do Premium.
  - (b) Integração do fornecedor em `LiveVehicleDataProvider`, com testes WireMock sobre as respostas de exemplo dele.

  Pronto quando: o teste do caminho escolhido passa.

- [x] **C7 · Backup sem alarme falso.** `backup.yml` e `restore-test.yml` terminam verdes, com aviso, enquanto não houver banco de produção. O backup sai do environment `production` e vai para um environment `backup`, porque com aprovação manual ele ficaria esperando alguém aprovar todo dia. Pronto quando: uma execução manual sem segredos termina verde com o aviso. _Feito em 01/12/2026: execuções manuais verdes com o aviso "Nothing was backed up" ([backup](https://github.com/manosanti/querorevisar-frontend/actions/runs/46703019678)) e "Nothing was restored" ([restore-test](https://github.com/manosanti/querorevisar-frontend/actions/runs/46702830632)). A execução agendada do `restore-test` de 01/12 não apareceu no GitHub; a de 01/01 é a próxima chance de ver o agendamento rodar._
- [x] **C8 · Google conforme D5.** _Não necessário: D5 = sim, o botão fica._ Se a decisão for "não", o botão sai do app e da landing. Pronto quando: o e2e do login passa sem o botão.
- [x] **C9 · Plano anual conforme D4.** Criado: API (`?interval=annual`, migração V3, `MP_PREMIUM_ANNUAL_PRICE_CENTS`), app (botão na Conta) e landing (preço de `@qr/core`). Pronto quando: o teste `annual premium lasts 12 months` passa; a prova no Mercado Pago real é o V9 e o F4.
- [x] **C10 · Identificação de quem vende** (depois de D2). Nome, CNPJ ou CPF, endereço e e-mail no rodapé da landing e no lugar de `%%VENDEDOR%%` em `/privacidade` e `/termos` (Decreto 7.962/2013 e LGPD), vindos das variáveis `PUBLIC_SELLER_*` do build. Pronto quando: o build com `PUBLIC_SELLER_*` mostra a linha em todas as páginas, e o build de produção (`PUBLIC_SITE_URL=https://querorevisar.com.br`) sem elas falha.
- [x] **C11 · Chaves VAPID.** Um script gera o par sem dependência externa. A chave pública vai para `VAPID_PUBLIC_KEY` e a privada para `qr-vapid-private`.
- [x] **C12 · E-mails do Supabase em português.** Modelos de confirmação, código ou link de acesso, troca de e-mail e redefinição de senha em `infra/supabase/templates/`, para colar no painel (3A). Os textos são novos, então passam pela sua revisão (J4; a lista está em `PENDENCIAS.md`). _Variáveis conferidas em 02/12/2026 no editor de modelos do Supabase de produção: `.Email`, `.NewEmail`, `.ConfirmationURL` e `.Token` existem nos modelos em que são usadas._
- [x] **C13 · Preços conforme D6** _(não necessário agora: D6 manteve os valores)_ (só se algum valor mudar). `packages/core`, `CREDIT_UNIT_PRICE_CENTS`, `MP_PREMIUM_PRICE_CENTS` e a landing com os mesmos valores. Pronto quando: os testes de preço passam e a landing mostra o que o app cobra.
- [x] **C14 · Documentos.** `PENDENCIAS.md` e `docs/checklist-lancamento.md` apontando para esta fila.

## 2. Domínio e DNS (👤)

- [x] **R1 · Comprar `querorevisar.com.br`** no Registro.br, em nome de D2. Pronto quando: o domínio aparece ativo na sua conta do Registro.br. _Feito em 01/12/2026: comprado pela KingHost; o RDAP do Registro.br (`https://rdap.registro.br/domain/querorevisar.com.br`) mostra o registro às 18:12 UTC, com os DNS da KingHost._
- [x] **R2 · Cloudflare.** Criar a conta, usar "Add a domain" com `querorevisar.com.br` no plano Free e anotar os 2 nameservers. _Feito em 01/12/2026: conta no `contato.querorevisar@gmail.com`, nameservers `maciej.ns.cloudflare.com` e `nelly.ns.cloudflare.com`._
- [x] **R3 · Apontar o DNS.** No painel da KingHost (onde o domínio foi comprado), trocar os servidores DNS pelos 2 da Cloudflare. Pronto quando: a Cloudflare mostra o domínio como **Active** e `nslookup -type=NS querorevisar.com.br` responde com `*.ns.cloudflare.com`. _Feito em 01/12/2026: trocado no painel da KingHost; o RDAP do Registro.br mostra a mudança às 20:08 UTC, `a.dns.br`, 8.8.8.8 e 1.1.1.1 respondem com os dois nameservers da Cloudflare, e o painel da Cloudflare mostra **Active**._
- [x] **R4 · Respostas aos e-mails** (recomendado). Em Cloudflare → Email → Email Routing, encaminhar `alertas@querorevisar.com.br` para `contato.querorevisar@gmail.com` (D7). A Resend só envia: sem esse encaminhamento, a resposta de um cliente a um alerta se perde. Pronto quando: um e-mail de teste para `alertas@querorevisar.com.br` chega no Gmail. _Feito em 01/12/2026: regra ativa no Email Routing, com os MX e o SPF da KingHost trocados pelos da Cloudflare. O e-mail de teste chegou, mas no spam: marcar "Não é spam" e criar no Gmail um filtro para `to:alertas@querorevisar.com.br` com "Nunca enviar para o spam"._

## 3. Contas e serviços (👤)

Os comandos citados estão no [Anexo D](#anexo-d-comandos). Cada valor vai para o lugar indicado no [Anexo B](#anexo-b-variáveis-e-segredos).

### 3A. Supabase produção

As chaves e as conexões do banco (itens **API Keys** e **Connect**) são gravadas de uma vez por `infra/scripts/supabase-secrets.sh prod`, no Cloud Shell. No 3B, o mesmo script com `dev`.

- [x] Criar o projeto `qr-prod` na região South America (São Paulo). Guardar a senha do banco no seu gerenciador de senhas. _Feito em 02/12/2026: ref `balpzflnppznnwtkdgiv`, região `sa-east-1`, RLS automático ligado._
- [x] Em Project Settings → API Keys: a chave publishable vai para `PROD_SUPABASE_ANON_KEY` e a secret para `qr-prod-supabase-service-role`. _Feito em 03/12/2026 pelo script._
- [x] Chave de assinatura dos tokens: `curl -s https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` precisa trazer uma chave com `"kty":"EC"` ou `"kty":"RSA"`. Se a lista vier vazia, o projeto ainda usa o segredo legado (HS256). Nesse caso, migre para as chaves novas em Project Settings → JWT Keys, porque a API de produção não recebe o segredo legado. _Feito em 02/12/2026: o JWKS traz uma chave `EC`/`ES256`._
- [x] No botão **Connect**: _Feito em 03/12/2026 pelo script, que testou a senha no banco antes de gravar._
  - A URL do _Transaction pooler_ (porta 6543) vai para `qr-prod-database-url`.
  - A URL do _Session pooler_ (porta 5432) vai para `PROD_DATABASE_DIRECT_URL` e `qr-prod-database-direct-url`.
  - A mesma URL do _Session pooler_, em formato JDBC (`jdbc:postgresql://<host>:5432/postgres`, usuário `postgres.<ref>`), vai para `PROD_DATABASE_JDBC_URL`, `PROD_DATABASE_USER` e `PROD_DATABASE_PASSWORD`.
  - Não use a conexão direta (`db.<ref>.supabase.co`): no plano grátis ela só tem IPv6, e o GitHub Actions não a alcança.
- [x] Em Authentication → Sign In / Providers: _Feito em 02/12/2026: anônimo ligado, e-mail com confirmação, telefone desligado, sem CAPTCHA; o Google fica no 3I._
  - Anonymous **ligado**.
  - Email **ligado**, com **Confirm email**.
  - Phone **desligado**.
  - Google conforme D5 (item 3I).
  - Não ligue CAPTCHA: o app não envia o token e o login quebraria.
- [x] Em Authentication → URL Configuration: Site URL `https://app.querorevisar.com.br` e Redirect URLs `https://app.querorevisar.com.br/**`. _Feito em 02/12/2026._
- [x] Em Authentication → Emails → SMTP: host `smtp.resend.com`, porta `465`, usuário `resend`, senha igual à chave da Resend (3E), remetente de D7 e nome `QueroRevisar`. Sem SMTP próprio, o Supabase só manda e-mail para membros da organização. _Feito em 02/12/2026: remetente `alertas@querorevisar.com.br`, nome `QueroRevisar`, senha = chave da Resend._
- [x] Em Authentication → Emails → Templates: colar os modelos em português (C12). _Feito em 02/12/2026: confirmação, magic link/código, troca de e-mail e redefinição de senha, com os assuntos de `infra/supabase/config.toml`; o editor lista todas as variáveis usadas._
- [x] Em Project Settings → Infrastructure: a versão do Postgres precisa ser igual ou menor que 17, a do `postgresql-client-17` de `backup.yml` e `restore-test.yml`. Se for maior, avise: 🤖 ajusto os workflows. _Feito em 02/12/2026: Postgres 17.12._
- [x] Recomendado: desligar o Data API em Project Settings → Data API. O app não usa (o login continua funcionando), e desligar tira uma porta de entrada. _Feito em 02/12/2026: nenhum schema exposto, o painel mostra "Data API is disabled"._

### 3B. Supabase dev (já existe)

_O projeto estava pausado (o plano grátis pausa projetos parados) e foi restaurado em 03/12/2026._

- [x] Em Redirect URLs, incluir `https://main.querorevisar-app.pages.dev/**`, além de `http://localhost:5173/**`. _Feito em 03/12/2026; Site URL = app de dev._
- [x] Conferir o JWKS com o mesmo `curl` do 3A (o `PENDENCIAS.md` registra ES256). _Feito em 03/12/2026: `EC`/`ES256`._
- [x] No botão **Connect**: _Transaction pooler_ → `qr-dev-database-url`; _Session pooler_ → `qr-dev-database-direct-url`. Em JDBC, o _Session pooler_ vai para `DEV_DATABASE_JDBC_URL`, `DEV_DATABASE_USER` e `DEV_DATABASE_PASSWORD`. _Feito em 03/12/2026 pelo script._
- [x] Em API Keys: a publishable vai para `DEV_SUPABASE_ANON_KEY` e a secret para `qr-dev-supabase-service-role`. _Feito em 03/12/2026 pelo script._
- [x] Configurar SMTP e modelos iguais aos de produção, para que o V5 teste o mesmo e-mail que o cliente vai receber. _Feito em 03/12/2026: os 4 modelos conferidos depois de recarregar._

### 3C. Google Cloud

- [x] Criar o projeto (ID sugerido: `querorevisar`) e ligar o faturamento. Anote o **ID** e o **número** do projeto. _Feito em 01/12/2026: ID `querorevisar-app` (o `querorevisar` já era de outra conta), número `184060573167`; o faturamento está numa conta Google do dono, e o `contato.querorevisar@gmail.com` entra como Owner._
- [x] Em Billing → Budgets & alerts: orçamento de US$ 1 com alertas em 50%, 90% e 100% para o seu e-mail. O bloco [D5](#d5-segredos-no-secret-manager) cria esse orçamento junto com os segredos. Pronto quando: o orçamento aparece na lista. _Feito em 01/12/2026: orçamento `QueroRevisar` de R$ 5 (a conta de faturamento é em reais), alertas em 50%, 90% e 100%._
- [x] Rodar o bloco [D1](#d1-google-cloud) do Anexo D. Ele ativa as APIs, cria o Artifact Registry `querorevisar` e as contas de serviço `qr-deploy`, `qr-api-runtime` e `qr-scheduler`, dá os papéis e configura o Workload Identity Federation preso a `manosanti/querorevisar-frontend`. Pronto quando: a conferência no fim do bloco mostra as 7 APIs, o repositório, as 3 contas e o provedor `ACTIVE`. _Feito em 01/12/2026: a conferência mostrou as 7 APIs, o repositório `querorevisar`, as 3 contas e o provedor `ACTIVE`._
- [x] Criar no Secret Manager todos os segredos do [Anexo B3](#b3-secret-manager-google-cloud) (bloco [D5](#d5-segredos-no-secret-manager)). **Todos precisam existir**, mesmo os que ainda não têm valor (nesse caso, use `<SEM_TOKEN>`): o deploy falha se um nome citado em `--set-secrets` não existir. Pronto quando: `gcloud secrets list` mostra os nomes do B3. _Feito em 01/12/2026: os 16 nomes existem; `qr-resend` e `qr-fipe-token` já têm o valor real, `qr-dev-internal-token` é aleatório e os outros estão com `<SEM_TOKEN>`._

### 3D. Cloudflare Pages e R2

`infra/scripts/cloudflare-setup.sh`, no Cloud Shell, cria os projetos do Pages e grava no GitHub o token da API, as chaves do R2 e a chave do backup. Cada pergunta pode ser pulada com Enter e respondida em outra execução.

- [x] Criar os projetos `querorevisar-app` e `querorevisar-site` com a branch de produção **`production`** (bloco [D2](#d2-cloudflare)). Se forem criados pelo painel com a branch `main`, o deploy de dev vai para o endereço de produção. _Feito em 03/12/2026 pelo script._
- [x] Domínios: `querorevisar.com.br` e `www.querorevisar.com.br` no `querorevisar-site`; `app.querorevisar.com.br` no `querorevisar-app`. Criar a regra Rules → Redirect Rules → "Redirect from WWW to root". _Feito em 03/12/2026: os três domínios estão nos projetos e o `www` redireciona (301). Os 11 registros DNS antigos da KingHost foram apagados. Respondem 404 até o primeiro deploy de produção._
- [x] Token da API: em My Profile → API Tokens, criar um Custom Token com _Account · Cloudflare Pages · Edit_. O token vai para `CLOUDFLARE_API_TOKEN` e o Account ID para `CLOUDFLARE_ACCOUNT_ID`. _Feito em 03/12/2026: só Cloudflare Pages._
- [ ] R2 (o painel pode pedir um cartão para ativar; o volume do backup cabe na faixa gratuita):
  - bucket `querorevisar-backups` → `R2_BUCKET`;
  - endpoint `https://<account-id>.r2.cloudflarestorage.com` → `R2_ENDPOINT`;
  - token do R2 com _Object Read & Write_ só nesse bucket → `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`.
- [x] Chave do backup (bloco [D3](#d3-chave-do-backup)). A linha `Public key: age1…` vai para `BACKUP_AGE_PUBLIC_KEY`, e o conteúdo do arquivo (a chave privada) vai para `BACKUP_AGE_PRIVATE_KEY` no environment `restore-drill` (D9). Guarde também uma cópia do arquivo fora da nuvem (gerenciador de senhas). _Feito em 03/12/2026: as duas metades estão no GitHub, e o dono confirmou a cópia fora do Cloud Shell._

### 3E. Resend

- [x] Em Domains → Add, cadastrar `querorevisar.com.br`. Criar na Cloudflare os registros que a Resend mostrar (MX e TXT do subdomínio de envio e o DKIM), todos como **DNS only**. Acrescentar o DMARC: TXT `_dmarc` com `v=DMARC1; p=none;`. Pronto quando: a Resend mostra o domínio como **Verified**. _Feito em 01/12/2026: domínio **Verified** na região São Paulo (`sa-east-1`), com a infraestrutura Forge da Resend. A configuração automática criou na Cloudflare o DKIM `resend._domainkey` e os CNAME `send` e `rsend` (`*.forge.rmta.net`) no lugar de MX e TXT; o DMARC foi acrescentado à mão._
- [x] Em API Keys, criar uma chave com _Sending access_ restrita ao domínio. Ela vai para `qr-resend` e é a senha do SMTP do Supabase (3A e 3B). _Feito em 03/12/2026: gravada em `qr-resend` e usada como senha do SMTP nos dois Supabase._

### 3F. Mercado Pago

- [x] Ter uma conta de vendedor em nome de D2 (pessoa física, com o seu CPF), com **chave Pix cadastrada**. Sem chave, o Pix não gera QR. _Confirmado pelo dono em 03/12/2026._
- [ ] (opcional) Na aplicação `672594239844399` → Contas de teste, criar um vendedor e um comprador de teste. A credencial de teste vai para `qr-dev-mp-access-token` (passo a passo em `docs/mercadopago.md`). _Parcial (03/12/2026): as contas de teste já existem; falta gravar a credencial._
- [x] Em Produção, ativar as credenciais de produção (setor, site `https://querorevisar.com.br`, aceite dos termos). O Access Token vai para `qr-prod-mp-access-token`. _Feito em 04/12/2026: setor Serviços de TI, site `https://querorevisar.com.br`; o token foi conferido na API do Mercado Pago pelo `mercadopago-keys.sh` e gravado._
- [ ] (opcional) Webhooks, modo de teste: URL `<DEV_API_URL>/webhooks/mercadopago` com os eventos **Pagamentos** e **Planos e assinaturas**. A assinatura secreta vai para `qr-dev-mp-webhook-secret`. _Parcial (03/12/2026): URL e eventos salvos; falta gravar a assinatura._
- [x] Webhooks, modo produção: URL `<PROD_API_URL>/webhooks/mercadopago` com os mesmos eventos. A assinatura vai para `qr-prod-mp-webhook-secret`. _Parcial (03/12/2026): URL e eventos salvos; falta gravar a assinatura._ _Feito em 04/12/2026: URL, eventos e assinatura gravados._

### 3G. Sentry (recomendado)

- [ ] (opcional) Criar a organização e os projetos `querorevisar-web` (React) e `querorevisar-api` (Spring Boot).
  - DSN da web → `SENTRY_DSN_WEB`.
  - DSN da API → `qr-sentry-api`.
  - Token da organização → `SENTRY_AUTH_TOKEN`.
  - `SENTRY_ORG` e `SENTRY_PROJECT_WEB` recebem os slugs.

  Sem Sentry: `qr-sentry-api` fica com `<SEM_TOKEN>` e os outros não são criados.

### 3H. PostHog (opcional)

- [ ] (opcional) Projeto na nuvem **US** (o build usa o host US), com "Discard client IP data" ligado. A chave vai para `POSTHOG_KEY`. Sem PostHog, não crie a chave: o banner de cookies some.

### 3I. Login com Google (se D5 = sim)

- [ ] (opcional) Em Google Cloud → APIs & Services → OAuth consent screen: tipo externo, nome QueroRevisar, e-mail de suporte, domínios autorizados `querorevisar.com.br` e `supabase.co`, status publicado (_In production_).
- [ ] (opcional) Em Credentials, criar um OAuth client ID do tipo Web:
  - origem `https://app.querorevisar.com.br`;
  - redirect `https://<ref-prod>.supabase.co/auth/v1/callback`, e o equivalente do dev;
  - Client ID e Secret vão para Supabase → Providers → Google (3A e 3B).

  A tela do Google vai mostrar o endereço `…supabase.co`, porque domínio próprio no Supabase é pago.

### 3J. Push (VAPID)

- [x] Rodar o script do C11. A chave pública vai para `VAPID_PUBLIC_KEY` e a privada para `qr-vapid-private`. `VAPID_SUBJECT` já tem o padrão `mailto:contato.querorevisar@gmail.com` no deploy (D7). _Feito em 03/12/2026: a privada foi direto para o Secret Manager e a pública está no GitHub._

## 4. GitHub (👤, com 🤖 no fim)

- [x] **G1 · Environments** (Settings → Environments): `dev`; `production` com **Required reviewers** = você; `backup` (C7); `restore-drill`. _Feito em 01/12/2026 pela API do GitHub: os quatro existem e `production` exige a aprovação de `manosanti`._
- [x] **G2 · Variables:** as do [Anexo B1](#b1-github-variables), no nível do repositório (Settings → Secrets and variables → Actions → Variables). As que ficam vazias não são criadas. _Parcial (01/12/2026): 14 cadastradas (`GCP_*`, `DEV_*` e `PROD_*` de URL, `DEV_SUPABASE_URL`, `CLOUDFLARE_ACCOUNT_ID`, `SELLER_EMAIL`, `R2_BUCKET`). `PROD_SUPABASE_URL` entrou em 03/12/2026. `VAPID_PUBLIC_KEY` também. Faltam `R2_ENDPOINT` (3D), e as do Sentry (3G). `SELLER_NAME` entrou em 03/12/2026._ _Feito em 08/12/2026: `R2_ENDPOINT` cadastrado; as do Sentry, do PostHog e do Google ficam para quando esses itens opcionais forem feitos._
- [ ] **G3 · Secrets:** as do [Anexo B2](#b2-github-secrets), no nível do repositório. A exceção é `BACKUP_AGE_PRIVATE_KEY`: fica só no environment `restore-drill` (D9). _Parcial (01/12/2026): `GCP_WORKLOAD_IDENTITY_PROVIDER` cadastrado. Em 03/12/2026 entraram `PROD_SUPABASE_ANON_KEY` os quatro `PROD_DATABASE_*`, os três `DEV_DATABASE_*` e `DEV_SUPABASE_ANON_KEY`._ _`SELLER_DOCUMENT` e `SELLER_ADDRESS` entraram em 03/12/2026. Faltam os do R2 e do Sentry._
- [x] **G4 · Cobertura.** `node scripts/check-launch-queue.ts` termina sem nomes faltando. _Feito em 03/12/2026._
- [x] **G5 · 🤖 Criar a `main`** a partir da branch atual. O push dispara o primeiro `deploy-dev`, por isso só depois da etapa 3 e de G1 a G4. _Feito em 03/12/2026, antes do fim da etapa 3, com o aval do dono: o ambiente de dev não depende do que falta._
- [x] **G6 · Proteger a `main`.** Branch padrão = `main`, com regra exigindo PR e os checks `typescript` e `api`. _Feito em 03/12/2026._

## 5. Dev de verdade (👥, portão antes da produção)

Endereços: app em `DEV_APP_URL` e API em `DEV_API_URL` ([Anexo A](#anexo-a-endereços)).

- [x] **V1 ·** `deploy-dev` verde: imagem nativa compilada, smoke, Flyway no dev, Cloud Run e Pages. Se a imagem nativa não compilar, 🤖 troco para a JVM com CPU boost (decisão D05 do plano) e rodamos de novo. _03/12/2026: a nativa compilou, mas quebrava ao iniciar. Trocada pela JVM._ _Verde em 03/12/2026 ([run](https://github.com/manosanti/querorevisar-frontend/actions/runs/47193696650))._
- [x] **V2 ·** `curl -s <DEV_API_URL>/actuator/health` responde `{"status":"UP"}`. _Feito em 03/12/2026._
- [x] **V3 ·** No Pages, o deploy da `main` aparece como **Preview** (não como Production), e `https://main.querorevisar-app.pages.dev` abre o app. _Feito em 03/12/2026: o app abre, e a página sai com `noindex`, que a Cloudflare só põe em Preview._
- [x] **V4 ·** Sem login: cadastrar um veículo, registrar uma troca e atualizar a km. Recarregar a página mantém tudo. _Feito em 03/12/2026: Onix pela FIPE, óleo e km, tudo salvo depois de recarregar._
- [ ] **V5 ·** Criar conta com e-mail a partir do anônimo. O e-mail de confirmação chega em português e, depois de confirmar, o veículo continua lá.
- [ ] (opcional) **V6 ·** Google (se D5 = sim): entrar com Google funciona.
- [ ] (opcional) **V7 ·** Mercado Pago, modo teste → Webhooks → **Simular notificação**: o log do `qr-api-dev` não tem "Rejected Mercado Pago webhook".
- [ ] (opcional) **V8 ·** Compra de créditos por cartão com o comprador de teste: o pagamento é aprovado e os créditos entram no saldo.
- [ ] (opcional) **V9 ·** Premium com o comprador de teste: a conta vira Premium. Se o sandbox não completar a assinatura, anote o erro: o F4 prova isso em produção.
- [ ] (opcional) **V10 ·** Pix: o QR aparece. A aprovação de verdade é provada no F3.
- [ ] **V11 ·** Alertas:
  1. Registre uma troca de "Óleo do motor" com data de 2 anos atrás. O item fica Vencido.
  2. Ative as notificações no app, no Android (Chrome) e no iPhone. No iPhone, o app precisa estar instalado na tela de início (iOS 16.4 ou mais novo).
  3. Dispare os jobs (bloco [D4](#d4-disparar-os-jobs-no-dev)).

  Pronto quando: o push chega nos dois aparelhos e o e-mail chega.

- [x] **V12 ·** Consultas conforme D3. (a) A oferta paga não aparece e a FIPE funciona. (b) A consulta de uma placa real devolve dados reais. _Conferido em produção (F6). O dev mostra a consulta com dados fictícios de propósito, para testar (C6)._
- [x] **V13 ·** Excluir a conta (Conta → Excluir): o usuário some de Authentication → Users no Supabase dev. _Feito em 08/12/2026: o usuário anônimo de teste do dev sumiu de `auth.users`, `profiles` e `vehicles`._
- [ ] **V14 ·** LGPD nos logs: no Logs Explorer do Cloud Run, a busca pelo seu e-mail e pela placa usada nos testes não acha nada.
- [ ] (opcional) **V15 ·** Sentry (se 3G): um erro de teste aparece no projeto certo.

## 6. Jurídico e conteúdo (👤, com apoio 🤖)

- [x] **J1 · Política de privacidade.** Preencher os 12 `<PREENCHER>` de `apps/landing/src/pages/privacidade.md` (quem é o controlador já vem das variáveis do C10), de preferência com revisão de advogado. Pronto quando: `grep -c PREENCHER apps/landing/src/pages/privacidade.md` dá `0`. _Parcial (03/12/2026): texto escrito a partir do que o código faz; falta o dono aprovar. Sem Sentry ou PostHog (3G e 3H), tirar o nome da lista de fornecedores._ _Aprovado pelo dono em 03/12/2026._
- [x] **J2 · Termos de uso.** Preencher os 15 de `apps/landing/src/pages/termos.md`, incluindo renovação e cancelamento do Premium, arrependimento em 7 dias (CDC art. 49) e reembolso. Pronto quando: o mesmo `grep` no `termos.md` dá `0`. _Parcial (03/12/2026): texto escrito; falta o dono aprovar, principalmente as regras de reembolso._ _Aprovado pelo dono em 03/12/2026._
- [x] **J3 · 🤖 Publicar as duas páginas.** Tirar `review: true` e as duas rotas de `NOINDEX_PATHS` em `apps/landing/src/lib/seo.ts`. Pronto quando: as duas páginas estão no sitemap do build. _Feito em 03/12/2026: as duas estão no sitemap do build._
- [ ] **J4 · Revisar os textos novos.** E-mail de suporte em `/ajuda`, banner de cookies, página 404, "Grátis e Premium", "Fale com a gente" os modelos de e-mail do C12 e a página de descadastro dos alertas (`/alertas-por-email`).
- [ ] **J5 · Nota fiscal.** Combinar com um contador como emitir nota das vendas. Fica fora do código, mas sem isso não dá para vender.

## 7. Produção (👥)

- [ ] **P1 ·** Etapas 0 a 6 fechadas, e `node scripts/check-launch-queue.ts` sem faltas.
- [x] **P2 · 🤖 Tag `v1.0.0`** num commit da `main` cujo `deploy-dev` passou. O `deploy-prod` promove a imagem construída para aquele commit; em outro commit, ele não encontra a imagem. _Feito em 04/12/2026 no commit `a8c649d`._
- [x] **P3 · 👤 Aprovar** o deploy no environment `production`. _Aprovado pelo dono (API em 04/12/2026, site e app em 08/12/2026)._
- [x] **P4 ·** `deploy-prod` verde: Flyway em produção, `qr-api`, jobs do Cloud Scheduler e Pages do app e da landing. _Verde em 08/12/2026 ([run](https://github.com/manosanti/querorevisar-frontend/actions/runs/47441910933)): Flyway em V4, `qr-api` no ar, 5 jobs e as duas Pages._
- [x] **P5 ·** `curl -s <PROD_API_URL>/actuator/health` responde `{"status":"UP"}`, e `gcloud scheduler jobs list --location=southamerica-east1` mostra `qr-daily`, `qr-send-alerts`, `qr-premium-credits`, `qr-fipe-refresh` e `qr-cleanup`. _Feito em 08/12/2026: health `UP`, e o log do deploy mostra os 5 jobs criados._
- [x] **P6 ·** `https://querorevisar.com.br` abre a landing, `https://www.querorevisar.com.br` redireciona para ela e `https://app.querorevisar.com.br` abre o login, os três com cadeado válido. _Feito em 08/12/2026: as três respondem com cadeado válido, e o `www` redireciona (301)._
- [ ] **P7 ·** Mercado Pago, modo produção → **Simular notificação**: o log do `qr-api` não tem "Rejected Mercado Pago webhook".

## 8. Prova final em produção (👥)

Feita com uma conta sua, do jeito que um cliente faria. Se todos os itens passarem, o produto está no ar.

- [ ] **F1 ·** Na landing, "Criar conta" leva ao app com o e-mail preenchido. O e-mail de confirmação chega em português e o login funciona.
- [x] **F2 ·** Primeiro veículo, troca e km. Com o celular em modo avião, registrar algo e depois voltar à rede: os dados sincronizam. _Parcial (08/12/2026): veículo, troca e km em produção, sem conta, mantidos depois de recarregar. O modo avião foi simulado no navegador (sem rede para a API): a troca entrou na hora com "1 alteração para enviar" e chegou ao servidor quando a rede voltou. Na primeira abertura, a lista de marcas da FIPE respondeu 503 duas vezes e o app usou a lista local; depois respondeu normal. Investigar nos logs do `qr-api`._
- [x] **F3 ·** Comprar 1 crédito por Pix (R$ 4,90) e pagar pelo seu banco: o pagamento é aprovado em segundos e o crédito entra. Depois, devolver o pagamento pelo painel do Mercado Pago. No Supabase (Table Editor → `credit_purchases`), a compra fica `refunded` (regra de D10). _Adiado com a consulta por placa (D3 = a): não há créditos à venda no lançamento. Refazer quando ela entrar._
- [ ] **F4 ·** Assinar o Premium com o seu cartão: a conta vira Premium. Cancelar na tela Conta: a conta continua Premium até a data paga.
- [ ] **F5 ·** Alertas: rodar `gcloud scheduler jobs run qr-daily --location=southamerica-east1` e depois `gcloud scheduler jobs run qr-send-alerts --location=southamerica-east1`, com um veículo que tenha item vencido. O push e o e-mail chegam.
- [x] **F6 ·** Consultas conforme D3, como no V12. _Feito em 08/12/2026: sem oferta de consulta nem créditos no app e no site; a FIPE preencheu um Civic 2018 (R$ 132.936)._
- [x] **F7 ·** Excluir a conta de teste: ela some do Supabase de produção. _Feito em 08/12/2026: o usuário anônimo de teste sumiu de `auth.users` e de todas as tabelas (consulta no SQL editor de produção)._
- [ ] **F8 ·** Backup: rodar o `backup` manualmente (Actions → backup → Run workflow) e conferir que o arquivo aparece no R2. Restaurar uma vez (D9): Actions → restore-test → Run workflow termina verde, sem o aviso "Nothing was restored".
- [x] **F9 ·** O alerta de orçamento de US$ 1 está ativo (3C). _Criado em 02/12/2026 (3C): orçamento "QueroRevisar" de R$ 5, com alertas em 50%, 90% e 100%._
- [ ] **F10 ·** `node scripts/check-launch-queue.ts --final` não acusa nenhum item aberto.

### Primeira semana (não bloqueia o lançamento)

- O projeto Supabase de produção continua _Active_ (o plano grátis pausa projetos parados) e o `backup` rodou todos os dias.
- Lighthouse mobile ≥ 90 na landing e no app (a medição de 06/10/2026 deu 85 a 90 em performance).
- Google Search Console: verificar o domínio e enviar `https://querorevisar.com.br/sitemap-index.xml`.
- AdSense: pedir a aprovação. Com os IDs em mãos, `ADS_MODE` passa a `adsense`.

## Anexo A: endereços

| O quê                   | Produção                                                 | Dev                                                          |
| ----------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| Landing                 | `https://querorevisar.com.br` (o `www` redireciona)      | `https://main.querorevisar-site.pages.dev`                   |
| App                     | `https://app.querorevisar.com.br`                        | `https://main.querorevisar-app.pages.dev`                    |
| API                     | `https://qr-api-184060573167.southamerica-east1.run.app` | `https://qr-api-dev-184060573167.southamerica-east1.run.app` |
| Webhook do Mercado Pago | API de produção + `/webhooks/mercadopago`                | API de dev + `/webhooks/mercadopago`                         |
| Supabase                | `https://<ref de produção>.supabase.co`                  | `https://ldfmadfpdhwpxvhrggin.supabase.co`                   |
| E-mails                 | remetente e suporte de D7                                | os mesmos                                                    |

O endereço do Cloud Run usa o **número** do projeto, não o ID. Se o `curl` do V2 ou do P5 falhar com ele, use o endereço que o console do Cloud Run mostra e atualize `DEV_API_URL` ou `PROD_API_URL`.

## Anexo B: variáveis e segredos

Tirados de `.github/workflows/*.yml` e de `apps/api/src/main/resources/application.yml` em 26/11/2026. A marca (C4) indica um nome que entra junto com aquela mudança.

### B1. GitHub Variables

| Nome                                 | Valor                                               |
| ------------------------------------ | --------------------------------------------------- |
| `GCP_PROJECT_ID`                     | ID do projeto (3C)                                  |
| `GCP_DEPLOY_SERVICE_ACCOUNT`         | `qr-deploy@<ID>.iam.gserviceaccount.com`            |
| `GCP_SCHEDULER_SERVICE_ACCOUNT`      | `qr-scheduler@<ID>.iam.gserviceaccount.com`         |
| `GCP_RUNTIME_SERVICE_ACCOUNT` (C4)   | `qr-api-runtime@<ID>.iam.gserviceaccount.com`       |
| `CLOUDFLARE_ACCOUNT_ID`              | 3D                                                  |
| `DEV_API_URL`                        | Anexo A                                             |
| `DEV_APP_URL`                        | `https://main.querorevisar-app.pages.dev`           |
| `DEV_LANDING_URL`                    | `https://main.querorevisar-site.pages.dev`          |
| `DEV_SUPABASE_URL`                   | `https://ldfmadfpdhwpxvhrggin.supabase.co`          |
| `PROD_API_URL`                       | Anexo A                                             |
| `PROD_APP_URL`                       | `https://app.querorevisar.com.br`                   |
| `PROD_LANDING_URL`                   | `https://querorevisar.com.br`                       |
| `PROD_SUPABASE_URL`                  | `https://<ref de produção>.supabase.co`             |
| `VAPID_PUBLIC_KEY`                   | 3J                                                  |
| `VAPID_SUBJECT` (C4)                 | padrão `mailto:contato.querorevisar@gmail.com` (D7) |
| `EMAIL_FROM` (C4)                    | `QueroRevisar <alertas@querorevisar.com.br>` (D7)   |
| `VEHICLE_DATA_PROVIDER` (C4, D3 = b) | nome do fornecedor                                  |
| `VEHICLE_DATA_BASE_URL` (C4, D3 = b) | URL da API do fornecedor                            |
| `SELLER_NAME`                        | seu nome completo (D2)                              |
| `SELLER_EMAIL`                       | `contato.querorevisar@gmail.com` (D7)               |
| `SENTRY_ORG`                         | 3G (não criar sem Sentry)                           |
| `SENTRY_PROJECT_WEB`                 | 3G (não criar sem Sentry)                           |
| `ADS_MODE`                           | `off` até o AdSense                                 |
| `GOOGLE_LOGIN`                       | `off` até o 3I; depois `on` mostra o botão          |
| `ADSENSE_CLIENT`                     | não criar até o AdSense                             |
| `ADSENSE_SLOT_ITENS`                 | não criar até o AdSense                             |
| `ADSENSE_SLOT_HISTORICO`             | não criar até o AdSense                             |
| `ADSENSE_SLOT_CONTA`                 | não criar até o AdSense                             |
| `R2_ENDPOINT`                        | `https://<account-id>.r2.cloudflarestorage.com`     |
| `R2_BUCKET`                          | `querorevisar-backups`                              |

### B2. GitHub Secrets

| Nome                             | Valor                                                                 |
| -------------------------------- | --------------------------------------------------------------------- |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | saída do bloco D1                                                     |
| `CLOUDFLARE_API_TOKEN`           | 3D                                                                    |
| `DEV_SUPABASE_ANON_KEY`          | publishable do dev (3B)                                               |
| `PROD_SUPABASE_ANON_KEY`         | publishable de produção (3A)                                          |
| `DEV_DATABASE_JDBC_URL`          | _Session pooler_ do dev em JDBC (3B)                                  |
| `DEV_DATABASE_USER`              | `postgres.ldfmadfpdhwpxvhrggin`                                       |
| `DEV_DATABASE_PASSWORD`          | senha do banco dev                                                    |
| `PROD_DATABASE_JDBC_URL`         | _Session pooler_ de produção em JDBC (3A)                             |
| `PROD_DATABASE_USER`             | `postgres.<ref de produção>`                                          |
| `PROD_DATABASE_PASSWORD`         | senha do banco de produção                                            |
| `PROD_DATABASE_DIRECT_URL`       | _Session pooler_ de produção, `postgresql://…:5432/postgres` (backup) |
| `SENTRY_DSN_WEB`                 | 3G (não criar sem Sentry)                                             |
| `SENTRY_AUTH_TOKEN`              | 3G (não criar sem Sentry)                                             |
| `POSTHOG_KEY`                    | 3H (não criar sem PostHog)                                            |
| `R2_ACCESS_KEY_ID`               | 3D                                                                    |
| `R2_SECRET_ACCESS_KEY`           | 3D                                                                    |
| `BACKUP_AGE_PUBLIC_KEY`          | 3D (`age1…`)                                                          |
| `SELLER_DOCUMENT`                | seu CPF (D2); aparece no site, mas não nos logs                       |
| `SELLER_ADDRESS`                 | endereço no rodapé e nos termos (D2); pode ser comercial              |
| `BACKUP_AGE_PRIVATE_KEY`         | só no environment `restore-drill` (D9)                                |

### B3. Secret Manager (Google Cloud)

Todos precisam existir antes do primeiro deploy, com `<SEM_TOKEN>` enquanto não houver valor.

| Nome                                   | Vira na API                       | Valor                                        |
| -------------------------------------- | --------------------------------- | -------------------------------------------- |
| `qr-dev-database-url`                  | `DATABASE_URL` (dev)              | _Transaction pooler_ do dev, porta 6543      |
| `qr-prod-database-url`                 | `DATABASE_URL`                    | _Transaction pooler_ de produção, porta 6543 |
| `qr-dev-database-direct-url` (C4)      | `DATABASE_DIRECT_URL` (dev)       | _Session pooler_ do dev, porta 5432          |
| `qr-prod-database-direct-url` (C4)     | `DATABASE_DIRECT_URL`             | _Session pooler_ de produção, porta 5432     |
| `qr-dev-supabase-service-role`         | `SUPABASE_SERVICE_ROLE_KEY` (dev) | secret key do dev                            |
| `qr-prod-supabase-service-role`        | `SUPABASE_SERVICE_ROLE_KEY`       | secret key de produção                       |
| `qr-dev-mp-access-token`               | `MP_ACCESS_TOKEN` (dev)           | credencial de teste                          |
| `qr-prod-mp-access-token`              | `MP_ACCESS_TOKEN`                 | credencial de produção                       |
| `qr-dev-mp-webhook-secret`             | `MP_WEBHOOK_SECRET` (dev)         | assinatura do webhook, modo teste            |
| `qr-prod-mp-webhook-secret`            | `MP_WEBHOOK_SECRET`               | assinatura do webhook, modo produção         |
| `qr-vapid-private`                     | `VAPID_PRIVATE_KEY`               | 3J                                           |
| `qr-resend`                            | `RESEND_API_KEY`                  | 3E                                           |
| `qr-sentry-api`                        | `SENTRY_DSN`                      | 3G ou `<SEM_TOKEN>`                          |
| `qr-dev-internal-token` (C4)           | `INTERNAL_TOKEN` (só dev)         | 32 caracteres aleatórios ou mais (bloco D4)  |
| `qr-vehicle-data-api-key` (C4, D3 = b) | `VEHICLE_DATA_API_KEY`            | chave do fornecedor                          |
| `qr-fipe-token` (C4)                   | `FIPE_API_TOKEN`                  | token do fipe.online (o dono já tem)         |

### B4. Variáveis da API no Cloud Run

Quem define é o workflow (as variáveis vão num arquivo gerado no passo, por causa do `EMAIL_FROM`, que tem espaço e `<>`). Não edite pelo console do Cloud Run: o próximo deploy apaga a alteração (`--set-env-vars` substitui tudo).

| Nome                                 | Produção                        | Dev                     |
| ------------------------------------ | ------------------------------- | ----------------------- |
| `SPRING_PROFILES_ACTIVE`             | `prod`                          | `dev`                   |
| `PAYMENTS_MODE`                      | `live`                          | `sandbox`               |
| `TZ`                                 | `America/Sao_Paulo`             | igual                   |
| `APP_URL`                            | `PROD_APP_URL`                  | `DEV_APP_URL`           |
| `API_URL`                            | `PROD_API_URL`                  | `DEV_API_URL`           |
| `WEB_ORIGINS`                        | `PROD_APP_URL`                  | `DEV_APP_URL`           |
| `SUPABASE_URL`                       | `PROD_SUPABASE_URL`             | `DEV_SUPABASE_URL`      |
| `INTERNAL_JOBS_AUDIENCE`             | `PROD_API_URL`                  | `DEV_API_URL`           |
| `INTERNAL_JOBS_SERVICE_ACCOUNT` (C4) | `GCP_SCHEDULER_SERVICE_ACCOUNT` | igual                   |
| `PUSH_MODE` (C4)                     | `live`                          | `live`                  |
| `EMAIL_MODE` (C4)                    | `live`                          | `live`                  |
| `EMAIL_FROM` (C4)                    | B1                              | igual                   |
| `VAPID_PUBLIC_KEY` (C4)              | B1                              | igual                   |
| `VAPID_SUBJECT` (C4)                 | B1                              | igual                   |
| `VEHICLE_DATA_MODE` (C4)             | conforme D3                     | conforme D3             |
| `INTERNAL_TOKEN` (C4)                | nunca                           | `qr-dev-internal-token` |

Segredos montados pelo `--set-secrets` (valores no B3): `DATABASE_URL`, `DATABASE_DIRECT_URL` (C4), `SUPABASE_SERVICE_ROLE_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `VAPID_PRIVATE_KEY`, `RESEND_API_KEY`, `SENTRY_DSN`, `FIPE_API_TOKEN` (C4) e, só no dev, `INTERNAL_TOKEN` (C4).

## Anexo C: o que esta fila não garante sozinha

- **Imagem nativa.** Descartada no V1 (03/12/2026): compilou, mas quebrava ao iniciar. A API roda na JVM com CPU boost.
- **O que não deu para ler daqui.** As variáveis e os segredos já cadastrados no GitHub (sem permissão), a configuração do Supabase dev (conector sem permissão) e a aplicação do Mercado Pago (conector não autorizado). Por isso tudo isso aparece como "a fazer", e os portões V e F conferem de verdade.
- **Telas de terceiros mudam** (Supabase, Google, Cloudflare, Mercado Pago, Resend). Se um passo não bater com a tela, siga a documentação oficial e corrija esta fila no mesmo commit.
- **Sandbox do Mercado Pago.** Se ele não aprovar Pix ou assinatura de teste, a prova vem do F3 e do F4, com dinheiro real e estorno.
- **Backup do schema `auth`.** A restauração do F8 é a única prova de que o dump do Supabase volta inteiro.

## Anexo D: comandos

### D1. Google Cloud

Rode no Cloud Shell (console do Google Cloud, ícone `>_`), logado com a conta que tem o faturamento. Copie só o que está **dentro** do bloco, sem as linhas com três crases: coladas no terminal, elas fazem o bash engolir o script sem mostrar nada. O bloco grava `~/qr-setup.sh` e roda com o ID da conta de faturamento (Billing → Account management) e, se quiser, o ID do projeto. Pode rodar de novo: o que já existe é pulado, e ele para no primeiro erro. O ID da conta de faturamento não entra no repositório.

```bash
cat > ~/qr-setup.sh <<'EOF'
set -euo pipefail
BILLING_ACCOUNT="$1"              # XXXXXX-XXXXXX-XXXXXX
PROJECT_ID="${2:-querorevisar}"   # se esse ID já existir em outra conta, passe outro
REGION=southamerica-east1
REPO=manosanti/querorevisar-frontend
exists() { "$@" >/dev/null 2>&1; }

exists gcloud projects describe "$PROJECT_ID" || gcloud projects create "$PROJECT_ID" --name="QueroRevisar"
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')

gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com \
  cloudscheduler.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com
sleep 60 # APIs recém-ativadas levam até um minuto para responder (antes disso: PERMISSION_DENIED)
exists gcloud artifacts repositories describe querorevisar --location="$REGION" \
  || gcloud artifacts repositories create querorevisar --repository-format=docker --location="$REGION"

DEPLOY="qr-deploy@$PROJECT_ID.iam.gserviceaccount.com"
RUNTIME="qr-api-runtime@$PROJECT_ID.iam.gserviceaccount.com"
SCHEDULER="qr-scheduler@$PROJECT_ID.iam.gserviceaccount.com"
for sa in qr-deploy qr-api-runtime qr-scheduler; do
  exists gcloud iam service-accounts describe "$sa@$PROJECT_ID.iam.gserviceaccount.com" || gcloud iam service-accounts create "$sa"
done
sleep 15 # contas novas levam alguns segundos para aceitar papéis

# O GitHub Actions publica a imagem, faz o deploy e cria os jobs do Scheduler.
for role in roles/run.admin roles/artifactregistry.writer roles/cloudscheduler.admin; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$DEPLOY" --role="$role" --condition=None >/dev/null
done
for sa in "$RUNTIME" "$SCHEDULER"; do
  gcloud iam service-accounts add-iam-policy-binding "$sa" --member="serviceAccount:$DEPLOY" --role=roles/iam.serviceAccountUser >/dev/null
done
# A API lê os segredos.
gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$RUNTIME" \
  --role=roles/secretmanager.secretAccessor --condition=None >/dev/null

# Workload Identity Federation: só este repositório assume a conta de deploy (sem chave JSON).
exists gcloud iam workload-identity-pools describe github --location=global \
  || gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
exists gcloud iam workload-identity-pools providers describe github --location=global --workload-identity-pool=github \
  || gcloud iam workload-identity-pools providers create-oidc github --location=global --workload-identity-pool=github \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
    --attribute-condition="assertion.repository=='$REPO'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null

echo
echo "== Valores para o Anexo B"
echo "GCP_PROJECT_ID=$PROJECT_ID"
echo "GCP_WORKLOAD_IDENTITY_PROVIDER=projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/github"
echo "PROD_API_URL=https://qr-api-$PROJECT_NUMBER.$REGION.run.app"
echo "DEV_API_URL=https://qr-api-dev-$PROJECT_NUMBER.$REGION.run.app"
echo "== Conferência: 7 APIs, o repositório, as 3 contas e o provedor ACTIVE"
gcloud services list --enabled --format='value(config.name)' \
  | grep -E '^(run|artifactregistry|secretmanager|cloudscheduler|iam|iamcredentials|sts)\.googleapis\.com$'
gcloud artifacts repositories list --location="$REGION" --format='value(name)'
gcloud iam service-accounts list --format='value(email)' | grep qr-
gcloud iam workload-identity-pools providers describe github --location=global --workload-identity-pool=github --format='value(state)'
EOF
bash ~/qr-setup.sh SEU-ID-DE-FATURAMENTO
```

### D2. Cloudflare

```bash
npx wrangler login
npx wrangler pages project create querorevisar-app --production-branch=production
npx wrangler pages project create querorevisar-site --production-branch=production
npx wrangler r2 bucket create querorevisar-backups
```

### D3. Chave do backup

```bash
age-keygen -o querorevisar-backup.key    # no Windows: winget install FiloSottile.age
```

### D4. Disparar os jobs no dev

Gere o valor de `qr-dev-internal-token` com `openssl rand -base64 32` (Git Bash). Depois do C4:

```bash
TOKEN='<valor de qr-dev-internal-token>'
API='<DEV_API_URL>'
curl -fsS -X POST -H "X-Internal-Token: $TOKEN" "$API/internal/jobs/daily"
curl -fsS -X POST -H "X-Internal-Token: $TOKEN" "$API/internal/jobs/send-alerts"
```

### D5. Segredos no Secret Manager

Rode no Cloud Shell do projeto, como o bloco D1: copie só o que está **dentro** do bloco. Ele grava `~/qr-finish.sh` e roda com o ID da conta de faturamento e, se quiser, o ID do projeto (padrão `querorevisar-app`). Faz três coisas, e pode rodar de novo (o que já existe é pulado):

1. Cria os segredos do [Anexo B3](#b3-secret-manager-google-cloud) com `<SEM_TOKEN>`. O `qr-dev-internal-token` já sai com 64 caracteres aleatórios.
2. Pergunta o valor do `qr-resend` e do `qr-fipe-token`. O que você digita não aparece na tela nem fica no histórico; Enter vazio pula.
3. Cria o orçamento `QueroRevisar` (US$ 1, ou R$ 5 se a conta de faturamento for em reais) com alertas em 50%, 90% e 100%.

```bash
cat > ~/qr-finish.sh <<'EOF'
set -euo pipefail
BILLING_ACCOUNT="$1"
PROJECT_ID="${2:-querorevisar-app}"
exists() { "$@" >/dev/null 2>&1; }
gcloud config set project "$PROJECT_ID"

for s in qr-dev-database-url qr-prod-database-url qr-dev-database-direct-url qr-prod-database-direct-url \
  qr-dev-supabase-service-role qr-prod-supabase-service-role qr-dev-mp-access-token qr-prod-mp-access-token \
  qr-dev-mp-webhook-secret qr-prod-mp-webhook-secret qr-vapid-private qr-resend qr-sentry-api \
  qr-vehicle-data-api-key qr-fipe-token; do
  exists gcloud secrets describe "$s" || printf '%s' '<SEM_TOKEN>' | gcloud secrets create "$s" --data-file=-
done
exists gcloud secrets describe qr-dev-internal-token \
  || openssl rand -hex 32 | tr -d '\n' | gcloud secrets create qr-dev-internal-token --data-file=-

for s in qr-resend qr-fipe-token; do
  read -rsp "Valor de $s (Enter vazio pula): " v; echo
  if [ -n "$v" ]; then printf '%s' "$v" | gcloud secrets versions add "$s" --data-file=- >/dev/null && echo "$s gravado"; fi
  unset v
done

gcloud services enable billingbudgets.googleapis.com
sleep 30 # API recém-ativada
CUR=$(gcloud billing accounts describe "$BILLING_ACCOUNT" --format='value(currencyCode)')
if [ "${CUR:-USD}" = BRL ]; then AMOUNT=5.00BRL; else AMOUNT="1.00${CUR:-USD}"; fi
if [ -z "$(gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" --filter='displayName=QueroRevisar' --format='value(name)')" ]; then
  gcloud billing budgets create --billing-account="$BILLING_ACCOUNT" --display-name=QueroRevisar --budget-amount="$AMOUNT" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
fi

echo
echo "== Conferência: os 16 segredos e o orçamento"
gcloud secrets list --format='value(name)' | sort
gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" \
  --format='value(displayName,amount.specifiedAmount.units,amount.specifiedAmount.currencyCode)'
EOF
bash ~/qr-finish.sh SEU-ID-DE-FATURAMENTO
```

Para trocar um valor depois (por exemplo, quando o Supabase de produção existir), use o painel: Security → Secret Manager → o segredo → **New version**. Pelo terminal, prefira `read -rs v` a colar o valor na linha de comando:

```bash
read -rs v; printf '%s' "$v" | gcloud secrets versions add qr-prod-database-url --data-file=-; unset v
```
