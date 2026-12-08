# Contrato da API (v1)

Base: `${API_URL}`. JSON em camelCase. Autenticação `Authorization: Bearer <JWT do Supabase>` em tudo, exceto onde indicado. Erros em `application/problem+json`. Escritas exigem `Idempotency-Key` (UUID). Dinheiro em centavos (`amountCents`). Datas ISO 8601.

## Públicas

| Método | Rota                           | Descrição                                                                       |
| ------ | ------------------------------ | ------------------------------------------------------------------------------- |
| GET    | /actuator/health               | saúde                                                                           |
| GET    | /v1/catalog/version            | `{ version: 12, url: "/catalog.v12.json" }`                                     |
| POST   | /webhooks/mercadopago          | webhook do MP (sem JWT; valida x-signature)                                     |
| POST   | /email-alerts/{token}?on=false | liga ou desliga os alertas por e-mail (link do próprio e-mail; fora do OpenAPI) |

## Conta

| Método | Rota          | Corpo / resposta                              |
| ------ | ------------- | --------------------------------------------- |
| GET    | /v1/me        | `{ id, isAnonymous, name, email, plan: "free" | "premium", premiumUntil, credits, flags: {...} }` (ETag) |
| PATCH  | /v1/me        | `{ name }`                                    |
| GET    | /v1/me/export | todos os dados do usuário (LGPD)              |
| DELETE | /v1/me        | exclui dados e usuário no Supabase            |

## Sync

| Método | Rota                    | Descrição                                                                                                                                                                                                                           |
| ------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | /v1/sync?since={cursor} | `{ cursor, catalogVersion, me, vehicles[], records[], lookups[], deleted: { vehicles[], records[] } }`. Sem `since` devolve tudo. ETag/304                                                                                          |
| POST   | /v1/sync                | `{ mutations: [{ id, type, payload, clientTime }] }` → `{ applied: [id], rejected: [{ id, problem }] , cursor }`. Tipos: vehicle.upsert, vehicle.archive, vehicle.restore, vehicle.delete, record.upsert, record.delete, vehicle.km |

## Veículos

| Método | Rota                      | Corpo                                                                                                                                                               |
| ------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | /v1/vehicles              | lista (ativos e arquivados)                                                                                                                                         |
| POST   | /v1/vehicles              | `{ id, type, brand, model, year, km, plate?, fipeBrandCode?, fipeModelCode?, fipeYearCode?, replacesVehicleId? }` → 402 problem `vehicle-limit` no plano grátis     |
| PATCH  | /v1/vehicles/{id}         | campos editáveis                                                                                                                                                    |
| POST   | /v1/vehicles/{id}/km      | `{ km }` ou `{ confirmEstimate: true }` → veículo atualizado                                                                                                        |
| POST   | /v1/vehicles/{id}/archive | vendido/trocado                                                                                                                                                     |
| POST   | /v1/vehicles/{id}/restore | 402 no plano grátis                                                                                                                                                 |
| DELETE | /v1/vehicles/{id}         | soft delete com registros                                                                                                                                           |
| GET    | /v1/vehicles/{id}/fipe    | `{ valueCents, referenceMonth, deltaPct30d, updatedAt, history: [{ referenceMonth, valueCents }] }` (cache 7 dias; `history`: até 6 meses, do mais antigo ao atual) |

## Registros

| Método | Rota                      | Corpo                                                                            |
| ------ | ------------------------- | -------------------------------------------------------------------------------- |
| GET    | /v1/vehicles/{id}/records | lista; plano grátis limitado a 12 meses (`locked: true` quando há mais)          |
| POST   | /v1/records               | `{ id (uuid v7), vehicleId, itemId, km, date?, costCents?, brand?, where: "home" | "shop" }` |
| PATCH  | /v1/records/{id}          |                                                                                  |
| DELETE | /v1/records/{id}          | soft delete                                                                      |

## Catálogo e referência

| Método | Rota                                                            | Descrição                   |
| ------ | --------------------------------------------------------------- | --------------------------- |
| GET    | /v1/catalog/vehicles/{type}/brands                              | marcas FIPE (cache 30 dias) |
| GET    | /v1/catalog/vehicles/{type}/brands/{brand}/models               | modelos                     |
| GET    | /v1/catalog/vehicles/{type}/brands/{brand}/models/{model}/years | anos                        |
| GET    | /v1/catalog/manufacturer-plan?brand=&model=                     | plano do fabricante ou 404  |

## Push

| Método | Rota                   | Corpo                                             |
| ------ | ---------------------- | ------------------------------------------------- |
| POST   | /v1/push/subscriptions | `{ endpoint, keys: { p256dh, auth }, userAgent }` |
| DELETE | /v1/push/subscriptions | `{ endpoint }`                                    |

## Premium (Mercado Pago)

| Método | Rota                         | Descrição                                                                       |
| ------ | ---------------------------- | ------------------------------------------------------------------------------- |
| POST   | /v1/billing/premium/checkout | `?interval=monthly\|annual` (padrão `monthly`) → `{ initPoint }` (redirecionar) |
| POST   | /v1/billing/premium/cancel   | cancela a assinatura; plano continua até `premiumUntil`                         |
| GET    | /v1/billing/premium          | `{ status, nextBillingDate, premiumUntil, interval }`                           |

## Créditos

| Método | Rota                       | Descrição                                                          |
| ------ | -------------------------- | ------------------------------------------------------------------ |
| GET    | /v1/credits/packs          | `[{ id, credits, priceCents, unitPriceCents, discountPct, tag? }]` |
| POST   | /v1/credits/purchases      | `{ packId, method: "pix"                                           | "card", payerCpf? }`→ pix:`{ purchaseId, status, qrCode, qrCodeBase64, expiresAt }`; card: `{ purchaseId, initPoint }` |
| GET    | /v1/credits/purchases/{id} | `{ status: pending                                                 | approved                                                                                                               | rejected | expired, credits }` |
| GET    | /v1/credits/ledger         | extrato                                                            |

## Consultas veiculares

| Método | Rota                 | Descrição                                                                                                                   |
| ------ | -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| GET    | /v1/lookups/products | produtos, créditos e partes                                                                                                 |
| POST   | /v1/lookups          | `{ plate, product, mine: boolean, vehicleId? }` → 402 problem `insufficient-credits` com `{ missing }`; 200 com o resultado |
| GET    | /v1/lookups          | histórico do usuário                                                                                                        |
| GET    | /v1/lookups/{id}     | resultado salvo (não cobra)                                                                                                 |

Resultado: `{ id, plate, product, createdAt, vehicle: { model, year, color, fuel, city }, sections: [{ key, title, rows: [{ label, value, tone: null|"ok"|"warn"|"over" }] }], summary: { flags: n } }`

## Internas (Cloud Scheduler, OIDC)

`POST /internal/jobs/daily` · `POST /internal/jobs/send-alerts` · `POST /internal/jobs/premium-credits` · `POST /internal/jobs/fipe-refresh` · `POST /internal/jobs/cleanup` (idempotency_keys e webhook_events antigos)

## Problemas (type)

`validation`, `not-found`, `vehicle-limit`, `history-locked`, `insufficient-credits`, `invalid-plate`, `provider-unavailable` (créditos estornados), `rate-limited`, `conflict`.

## Contrato executável

O contrato detalhado (nomes de schema, campos, obrigatoriedade, enums) está em `packages/api-client/openapi.yaml`. Os DTOs da API usam os mesmos nomes de schema e `pnpm api:gen` falha se o springdoc divergir dele (`packages/api-client/scripts/compare-contract.ts`). O cliente do front é gerado pelo orval a partir desse arquivo, e toda resposta consumida passa pelo schema Zod gerado (`api.*` em `packages/api-client/src/validated.ts`).

### Mutações do `POST /v1/sync`

| type                                                     | payload                                                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------------- |
| `vehicle.upsert`                                         | `VehicleCreate` (com `replacesVehicleId` para "Cadastrar o novo veículo") |
| `vehicle.archive` / `vehicle.restore` / `vehicle.delete` | `{ id }`                                                                  |
| `vehicle.km`                                             | `{ id, km }` ou `{ id, confirmEstimate: true }`                           |
| `record.upsert`                                          | `RecordCreate`                                                            |
| `record.delete`                                          | `{ id }`                                                                  |

O `id` da mutação é a chave de idempotência. O front aplica a mutação na hora (reducer em `apps/web/src/lib/data/state.ts`), guarda na fila do IndexedDB e reaplica a fila sobre cada `GET /v1/sync` até o servidor confirmar. Uma mutação rejeitada mostra o `title` do problema e força um sync completo, o que desfaz a mudança local.

### Somente em desenvolvimento e mock

| Método | Rota                                                                                            | Quando                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| POST   | /dev/auth/anonymous · /dev/auth/signup · /dev/auth/signin · /dev/auth/oauth · /dev/auth/recover | `AUTH_MODE=dev` (profile `local`, sem Supabase). Tokens HS256 emitidos pela própria API                        |
| POST   | /v1/mock/payments/{id}/approve                                                                  | `PAYMENTS_MODE=mock`. A página `/mock/checkout` do web chama esta rota e a API roda o mesmo handler do webhook |
