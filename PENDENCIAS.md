# Pendências do dono do projeto

Tudo aqui depende de você. Enquanto estiver `<SEM_TOKEN>` ou `<PREENCHER>`, a integração roda em modo mock e o app continua funcionando.

O roteiro ordenado até o lançamento, com decisões, contas, segredos e provas, está em [docs/fila-de-lancamento.md](docs/fila-de-lancamento.md). Este arquivo guarda o inventário do que depende do dono; em caso de dúvida sobre a ordem, vale a fila.

Legenda: 🔒 segredo (nunca no repositório) · ✏️ decisão ou dado não sigiloso · ⛔ bloqueia o lançamento

## Domínio e marca

- [x] ✏️⛔ Domínio final: `querorevisar.com.br` (decidido em 26/11/2026; a compra é o item R1 de `docs/fila-de-lancamento.md`). Usado em `WEB_ORIGINS`, `APP_URL`, `LANDING_URL`, e-mails e back_url do Mercado Pago.
- [ ] ✏️ E-mail remetente (sugestão: `alertas@querorevisar.com.br` e `suporte@querorevisar.com.br`) e e-mail de suporte.
- [ ] ✏️⛔ Texto da Política de privacidade e dos Termos de uso (LGPD).
- [x] ✏️ Quem vende: **CPF (pessoa física) por enquanto** (decidido em 27/11/2026; migrar para CNPJ depois, com um contador). Nome, CPF e endereço vão nas variáveis `SELLER_NAME`/`SELLER_EMAIL` e nos segredos `SELLER_DOCUMENT`/`SELLER_ADDRESS` do GitHub, nunca no repositório (item C10 da fila).

## Supabase (dev e prod)

Projeto dev (`ldfmadfpdhwpxvhrggin`) criado em 10/10/2026 e ligado ao `pnpm dev:all` pelo `.env.local` da raiz: login anônimo, cadastro com e-mail e confirmação testados (o anônimo vira conta sem perder o veículo). Tokens assinados com ES256 (JWKS): `SUPABASE_JWT_SECRET` não é necessário.

- [x] ✏️ `SUPABASE_URL`, 🔒 `SUPABASE_ANON_KEY` (publishable) e 🔒 `SUPABASE_SERVICE_ROLE_KEY` (secret) do dev, no `.env.local`.
- [x] ✏️ Dev: Anonymous sign-ins e Email (com confirmação) ligados, Phone desligado, Redirect URL `http://localhost:5173/**`.
- [ ] ✏️ Projeto de produção (`qr-prod`, São Paulo), com as mesmas configurações.
- [ ] 🔒 `DATABASE_URL` (Transaction pooler, 6543) e `DATABASE_DIRECT_URL` (Session pooler, 5432) de cada projeto, para o Cloud Run e o backup. Localmente os dados continuam no Postgres embutido.
- [ ] ✏️ No painel: Google (depende do OAuth Client), SMTP da Resend (sem ele o Supabase só manda e-mail para membros da organização, com limite baixo), Redirect URLs com o domínio.

- [ ] ✏️ E-mails do Supabase Auth em português (item J4 da fila), para revisar antes de colar no painel (modelos em `infra/supabase/templates/`, ligados no `infra/supabase/config.toml` do ambiente local). Os textos são novos, sem protótipo:
  - Confirmação (`confirmacao.html`): assunto "Confirme o seu e-mail no QueroRevisar"; "Confirme o seu e-mail"; "Falta só um passo para criar a sua conta no QueroRevisar. Confirme o e-mail {{ .Email }} para guardar os seus veículos e registros."; botão "Confirmar e-mail"; "Ou digite este código no app:"; "Se você não criou uma conta no QueroRevisar, pode ignorar este e-mail."
  - Link ou código de acesso (`acesso.html`): assunto "Seu acesso ao QueroRevisar"; "Use o botão abaixo para entrar na sua conta. O link vale por pouco tempo e só funciona uma vez."; botão "Entrar no QueroRevisar"; "Se você não pediu para entrar, pode ignorar este e-mail. Ninguém acessa a sua conta sem esse link ou código."
  - Troca de e-mail (`troca-email.html`): assunto "Confirme o novo e-mail do QueroRevisar"; "Você pediu para trocar o e-mail da sua conta de {{ .Email }} para {{ .NewEmail }}."; "Confirme para concluir a troca."; botão "Confirmar novo e-mail"; "Se você não pediu essa troca, ignore este e-mail e o e-mail da conta continua o mesmo."
  - Redefinição de senha (`redefinir-senha.html`): assunto "Redefina a sua senha do QueroRevisar"; "Recebemos um pedido para redefinir a senha da sua conta no QueroRevisar. Use o botão abaixo para escolher uma nova senha."; botão "Escolher nova senha"; "Se você não pediu, pode ignorar este e-mail. A sua senha atual continua valendo."
  - As variáveis (`{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .Email }}`, `{{ .NewEmail }}`) vêm do que eu conheço da documentação do Supabase Auth: o ambiente desta sessão não alcançou supabase.com para reconferir, então confira em https://supabase.com/docs/guides/auth/auth-email-templates e rode `pnpm dev:all` com Docker uma vez para ver os e-mails no Inbucket.

## Google

- [ ] 🔒 OAuth Client ID e Secret do Google (Google Cloud Console → Credentials) para o login com Google no Supabase.
- [ ] ✏️ ID do projeto Google Cloud (`GCP_PROJECT_ID`), região `southamerica-east1`.
- [ ] 🔒 Service account para o deploy pelo GitHub Actions (recomendado: Workload Identity Federation, sem chave JSON).
- [ ] ✏️ Alerta de orçamento de US$ 1 ativado.

## Mercado Pago

- [x] ✏️ Aplicação criada em 10/10/2026: `QueroRevisar`, id `672594239844399`, Brasil, produto Assinaturas, integração própria. Painel: https://www.mercadopago.com.br/developers/panel/app/672594239844399
- [ ] 🔒 `MP_ACCESS_TOKEN` de teste (sandbox) e de produção.
- [ ] 🔒 `MP_PUBLIC_KEY` de teste e de produção (só se usar Bricks no futuro).
- [ ] 🔒 `MP_WEBHOOK_SECRET` (Suas integrações → Webhooks → assinatura secreta), um por modo.
- [ ] ✏️ Configurar a URL de webhook: `https://<api>/webhooks/mercadopago` com os eventos Pagamentos e Planos e assinaturas.
- [ ] ✏️ Criar usuários de teste (comprador e vendedor) para o sandbox.
- [ ] ✏️ `MP_PREMIUM_PLAN_ID`: gerado ao rodar o script de criação do plano (F09.2), uma vez por ambiente.
- [ ] ✏️ Confirmar se o Pix exige CPF do pagador na sua conta. Se exigir, o sheet de compra ganha o campo CPF.

## FIPE

- [ ] 🔒 `FIPE_API_TOKEN` (fipe.online). Obrigatório no deploy (`qr-fipe-token` no Secret Manager): o dono já tem o token.

## Consulta veicular (placa)

- [ ] ✏️⛔ Escolher o fornecedor de dados (ver `docs/vehicle-data.md`).
- [ ] 🔒 `VEHICLE_DATA_API_KEY` e `VEHICLE_DATA_BASE_URL`.
- [ ] ✏️ Custo por consulta de cada produto do fornecedor, para validar a margem dos preços em créditos.

## E-mail, push, observabilidade

- [ ] 🔒 `RESEND_API_KEY` e domínio verificado na Resend.
- [ ] 🔒 `VAPID_PRIVATE_KEY` e ✏️ `VAPID_PUBLIC_KEY` (o par sai de `node scripts/gen-vapid.ts`; você só guarda a privada como segredo).
- [ ] 🔒 `SENTRY_DSN_WEB`, `SENTRY_DSN_API`, `SENTRY_AUTH_TOKEN` (source maps no CI).
- [ ] 🔒 `POSTHOG_KEY` (pública, mas em variável) e ✏️ `POSTHOG_HOST`.

## Cloudflare

- [ ] 🔒 `CLOUDFLARE_API_TOKEN` (Pages:Edit, R2:Edit) e ✏️ `CLOUDFLARE_ACCOUNT_ID`.
- [ ] 🔒 `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, ✏️ `R2_BUCKET` para backups.
- [ ] 🔒 `BACKUP_AGE_PUBLIC_KEY` (criptografia dos dumps; guarde a chave privada fora da nuvem).

## Anúncios

- [ ] ✏️ Conta AdSense aprovada e IDs dos blocos (`ADSENSE_CLIENT`, slots itens-lista, historico-rodape, conta-rodape). Até lá, `ADS_MODE=placeholder`.

## Decisões de produto ainda abertas

- [ ] ✏️ Preços finais: Premium R$ 14,90/mês; crédito avulso R$ 4,90; pacotes 5 = R$ 21,90, 12 = R$ 47,90, 30 = R$ 104,90 (valores de exemplo do protótipo).
- [ ] ✏️ Custo em créditos de cada consulta (protótipo: laudo 6, leilão 3, restrições 2, débitos 2, dados da placa 1, FIPE grátis).
- [ ] ✏️ Validade dos créditos (o protótipo não define; implementação padrão: não expiram).
- [ ] ✏️ Login com Apple: exige Apple Developer (US$ 99/ano). Fica atrás da flag `apple_login`.

## Configuração do GitHub Actions (F13)

Os workflows em `.github/workflows/` leem **variables** (não sigilosas) e **secrets** do repositório e dos environments `dev`, `production` e `restore-drill`. Configure o environment `production` com aprovação manual (Required reviewers).

- [ ] ✏️ Variables: `GCP_PROJECT_ID`, `GCP_DEPLOY_SERVICE_ACCOUNT`, `GCP_SCHEDULER_SERVICE_ACCOUNT`, `CLOUDFLARE_ACCOUNT_ID`, `DEV_API_URL`, `DEV_APP_URL`, `DEV_LANDING_URL`, `DEV_SUPABASE_URL`, `PROD_API_URL`, `PROD_APP_URL`, `PROD_LANDING_URL`, `PROD_SUPABASE_URL`, `VAPID_PUBLIC_KEY`, `SENTRY_ORG`, `SENTRY_PROJECT_WEB`, `ADS_MODE`, `ADSENSE_*`, `R2_ENDPOINT`, `R2_BUCKET`.
- [ ] 🔒 Secrets: `GCP_WORKLOAD_IDENTITY_PROVIDER`, `CLOUDFLARE_API_TOKEN`, `DEV_SUPABASE_ANON_KEY`, `PROD_SUPABASE_ANON_KEY`, `DEV_DATABASE_JDBC_URL`/`_USER`/`_PASSWORD`, `PROD_DATABASE_JDBC_URL`/`_USER`/`_PASSWORD`, `PROD_DATABASE_DIRECT_URL`, `SENTRY_DSN_WEB`, `SENTRY_AUTH_TOKEN`, `POSTHOG_KEY`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `BACKUP_AGE_PUBLIC_KEY`.
- [ ] 🔒 Secret Manager (Cloud Run, referenciados no `gcloud run deploy`): `qr-{dev,prod}-database-url`, `qr-{dev,prod}-supabase-service-role`, `qr-{dev,prod}-mp-access-token`, `qr-{dev,prod}-mp-webhook-secret`, `qr-vapid-private`, `qr-resend`, `qr-sentry-api`.
- [ ] ✏️ Projetos da Cloudflare Pages: `querorevisar-app` (web) e `querorevisar-site` (landing). Repositório do Artifact Registry: `querorevisar` em `southamerica-east1`.
- [ ] ✏️⛔ Teste mensal de restauração (`restore-test.yml`): precisa da chave **privada** do age no environment `restore-drill` (`BACKUP_AGE_PRIVATE_KEY`). Isso contraria "guardar a chave privada fora da nuvem". Alternativas: usar uma chave só para o teste, ou rodar `infra/backup/restore.sh` localmente uma vez por mês. Decida e, se for local, desative o agendamento do workflow.

## Ambiente local desta máquina

- [ ] ✏️ A virtualização está desligada na BIOS, então o Docker Desktop não sobe. Sem Docker, o `pnpm dev:all` usa Postgres embutido e o login local da API; os testes da API usam Postgres embutido em vez de Testcontainers. Para usar o Supabase local (login real, e-mail OTP, Google), habilite a virtualização (VT-x/AMD-V) no firmware e a "Plataforma da Máquina Virtual" do Windows.

## Landing (apps/landing)

- [ ] ✏️⛔ Texto final de `/privacidade` e `/termos` (`apps/landing/src/pages/privacidade.md` e `termos.md`). Hoje só há a estrutura com `<PREENCHER>` e o aviso "Texto em revisão"; as duas páginas ficam fora do Google (`noindex`, fora do sitemap) até o texto final. Ao publicar: remover `review: true` do frontmatter e as rotas de `NOINDEX_PATHS` em `apps/landing/src/lib/seo.ts`.
- [ ] ✏️ E-mail de suporte no fim de `/ajuda` (`<PREENCHER: e-mail de suporte>`).
- [x] ✏️ Plano anual: decidido em 26/11/2026 (R$ 149/ano = 10 × R$ 14,90). Implementado na API (`?interval=annual`, `MP_PREMIUM_ANNUAL_PRICE_CENTS`), no app (Conta) e na landing. Falta testar no sandbox do Mercado Pago (V9). Texto novo no app, para revisão: botão "Assinar por R$ 149/ano · R$ 12,42 por mês" na tela Conta. O botão "Assinar" da landing ainda não leva o anual escolhido ao app (o app abre o checkout mensal por padrão).
- [ ] ✏️ Botão "Apple" do protótipo da landing está escondido (`FEATURES.appleLogin`, decisão D07). Ligar junto com a flag `apple_login`.
- [ ] ✏️ "175 itens" (faixa de números e plano grátis) é o texto do protótipo; `data/catalog.json` tem 196 itens hoje. Confirmar o número.
- [ ] ✏️ Textos novos sem protótipo, para revisão: linha de identificação de quem vende no rodapé ("Nome · CPF 000.000.000-00 · Endereço · e-mail", também em `/privacidade` e `/termos`), banner "Cookies de análise" ("Usamos cookies de análise para entender como o site é usado. Nenhum dado pessoal é enviado…", "Recusar", "Aceitar"), bloco "Rever escolha" em `/privacidade`, página 404 ("Página não encontrada"), título "Grátis e Premium" em `/precos`, "Fale com a gente" em `/ajuda`, link "Pular para o conteúdo" (acessibilidade).
- [ ] 🔒 `PUBLIC_POSTHOG_KEY` da landing (sem ela não há banner nem analytics). ✏️ `PUBLIC_POSTHOG_HOST` é opcional (padrão `https://us.i.posthog.com`) e ainda não está em `env/landing.env.example`. No projeto PostHog, ativar "Discard client IP data" (LGPD).
- [ ] ✏️ `PUBLIC_SITE_URL` e `PUBLIC_APP_URL` de produção no build da landing (canonical, Open Graph, sitemap e robots usam `PUBLIC_SITE_URL`).
- Integração com o app (F06): a landing abre `PUBLIC_APP_URL/entrar` com `?mode=signup`, `?provider=google|apple`, `&plan=premium` e o e-mail digitado no fragmento (`#email=…`, nunca na query). O app precisa ler o fragmento e limpá-lo com `history.replaceState` antes de iniciar o PostHog. O botão "Consultar placa" de `/precos` abre `PUBLIC_APP_URL/consultas`.

## Acessibilidade (contraste)

- [ ] ✏️ O token `--subtle` (#929292) do protótipo tem contraste 3,1:1 sobre branco, abaixo do AA (4,5:1) para texto pequeno. Ele aparece em rótulos de tabela, "Publicidade", "Patrocinado" e textos de apoio. No login, o "OU" passou a usar `--muted` (#6a6a6a) para o Lighthouse/axe aprovar. Decidir se o token escurece no design system todo (uma mudança só em `packages/tokens`). Proposta: #767676 (4,54:1, o cinza mais claro que passa AA). A auditoria axe das telas logadas só acusa esse ponto: abas inativas, cabeçalhos de tabela, "Publicidade" e "Patrocinado". O teste `apps/web/e2e/a11y.spec.ts` ignora contraste até essa decisão.

## API (notas da implementação)

- [ ] ✏️ Compra de créditos e assinatura Premium em sandbox/live exigem conta com e-mail (o Mercado Pago pede `payer.email`, e a assinatura sem plano confere o e-mail do pagador). Hoje o usuário anônimo recebe "Crie uma conta com e-mail para comprar créditos." / "...assinar o Premium.". Decidir se fica assim (no modo mock funciona sem conta).
- [ ] ✏️ Premium: o checkout usa assinatura **sem plano** com `status: pending` (o Mercado Pago só aceita assinatura com plano junto com `card_token_id`, ou seja, formulário de cartão próprio). `MP_PREMIUM_PLAN_ID` fica opcional. Ver `docs/mercadopago.md`.
- [ ] ✏️ Estorno/chargeback de compra de créditos: a compra é marcada `refunded`, mas os créditos não são retirados automaticamente (revisão manual). Definir a regra.
- [ ] ✏️ Consulta "Meu veículo": o cadastro não tem cor, então a linha "Cor" mostra "—" (o protótipo mostrava a cor do carro de exemplo).
- [ ] 🔒 `SUPABASE_SERVICE_ROLE_KEY` é necessário para `DELETE /v1/me` apagar o usuário no Supabase Auth; sem ele os dados são apagados e o usuário do Auth fica (aviso no log).
- [ ] ✏️ `INTERNAL_JOBS_AUDIENCE` (URL do serviço no Cloud Run) e, opcional, `INTERNAL_JOBS_SERVICE_ACCOUNT` (e-mail da service account do Cloud Scheduler) para os jobs `/internal/jobs/*`.
- [ ] 🔒 `SENTRY_DSN` já está ligado na API (`sentry-spring-boot-4-starter`); com `<SEM_TOKEN>` o Sentry fica desligado.
