# Design system

Tudo extraído de `reference/QueroRevisar v14.dc.html` (redesenho de 08/12/2026: azul `#1640b8`, azul-marinho e amarelo, Archivo nos números e títulos grandes). Implementar em `packages/tokens` (CSS variables + TS) e `packages/ui`. A fonte dos valores é `packages/tokens/src/index.ts`; esta página explica o uso.

## Tipografia

- Família: **Figtree** (Google Fonts) 400, 500, 600, 700. Fallback `-apple-system, sans-serif`.
- Display: **Archivo** (eixos `wdth` 62–125 e `wght` 500–900), classe `font-display`. Usada no modelo do carro (800, `font-stretch: 112%`), nos títulos de seção da v14 (800, 108%), no hodômetro e nas placas (800, 75%) e nos números grandes (valores, saldo, pacotes).
- Corpo: 15px / 1.43, peso 500, cor `--ink`.
- `-webkit-font-smoothing: antialiased`. Números com `font-variant-numeric: tabular-nums` em km, valores, contadores.

| Token      | Tamanho   | Peso    | Tracking          | Uso                                                       |
| ---------- | --------- | ------- | ----------------- | --------------------------------------------------------- |
| display    | 30px      | 700     | -0.03em           | km no card do veículo, título do onboarding               |
| title      | 28px      | 700     | -0.01em a -0.02em | título de tela (Itens, Histórico, Conta, Consultar placa) |
| title-sm   | 26px      | 700     | -0.02em           | modelo no resultado da consulta                           |
| section    | 22px      | 600     | -0.02em           | "Precisa de atenção", "Veículos", "Planos"                |
| vehicle    | 22px      | 700     | -0.02em           | modelo no card                                            |
| card-title | 17–18px   | 600–700 | -0.02em           | títulos de card e sheet                                   |
| body-lg    | 15.5–16px | 500–600 | 0                 | nome de item, botões                                      |
| body       | 14–14.5px | 500     | 0                 | descrições                                                |
| small      | 13–13.5px | 500     | 0                 | linhas de apoio                                           |
| caption    | 12–12.5px | 500–600 | 0                 | rótulos, badges                                           |
| overline   | 11.5px    | 600–700 | .04em, uppercase  | "Publicidade", "Patrocinado"                              |

## Cores

Os nomes dos tokens são os de `packages/tokens/src/index.ts`. Principais:

| Token                              | Valor                         | Uso                                                             |
| ---------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| --primary                          | #1640b8                       | botões, links, foco, aba ativa, selo e barra "em dia"           |
| --primary-strong                   | #0f2f8a                       | hover, texto sobre --primary-tint                               |
| --primary-tint                     | #e8eefc                       | aba ativa da lateral, avatar, selo "em dia", banner de setup    |
| --primary-line                     | #c7d5f7                       | borda do banner "Completar agora"                               |
| --band                             | #0b1f3a                       | heros azul-marinho (carro, consulta, saldo), theme_color do PWA |
| --band-2 / --band-deep             | #12294a / #050f1e             | card escuro dentro do hero / fundo do hodômetro                 |
| --on-band / --on-band-2            | #b9c6dc / #d6deeb             | texto de apoio sobre o azul-marinho                             |
| --accent / --accent-ink            | #ffb020 / #1c1300             | CTA amarelo ("Está certo", "Consultar", "Pagar") e seu texto    |
| --accent-soft / --accent-text      | #fff3dc / #6b4400             | card "Dica do QueroRevisar"                                     |
| --accent-light                     | #ffcf6b                       | valores amarelos sobre o azul-marinho                           |
| --page                             | #f1f4f7                       | fundo do app                                                    |
| --line / --line-soft               | #e3e8ee / #eef1f4             | borda dos cards / divisória de linha e trilho de barra          |
| --ink / --ink-2 / --ink-3          | #222222 / #555555 / #5d6875   | texto principal / secundário / secundário frio                  |
| --muted / --subtle                 | #6a6a6a / #767676             | apoio / cabeçalho de tabela (a v14 usa #929292, que falha AA)   |
| --over-* / --warn-*                | iguais à v7                   | vencido e atenção                                               |
| --success / --success-bg           | #0f6b3a / #e6f6ec             | "Grátis", "Nada consta", economia                               |
| --mint                             | #8fd8b4                       | "Seu plano", "+2 créditos"                                      |
| --gauge-ok / -over / -none         | #3d7bff / #ff5a4e / #5a6a80   | arcos do medidor "Saúde do carro" (atenção usa --accent)        |
| --road / --road-line / --road-done | #2a3442 / #ffd25a / verde 28% | estrada "Próximas paradas"                                      |
| --plate-blue / --plate-ink         | #1a3fc0 / #0d1117             | placa Mercosul                                                  |
| --scrim-modal                      | rgba(20,28,28,.32)            | fundo do modal central (com desfoque de 3px)                    |

Toast: fundo --primary (sucesso) ou --over-fg (erro), texto branco.

## Raios

4 (barra de progresso), 6 (placa pequena), 8 (botões pequenos), 10 (botões e inputs da v14, nav), 11 (botões do hero), 12 (CTAs, segmented), 14–16 (cards internos, banner), 18 (tabelas), 20 (cards do painel), 22 (modal), 24 (heros e cards grandes), 28 (cartão do login), 50% (avatar, botões redondos).

## Sombras

- hero-media: `0 14px 30px rgba(0,0,0,.35)` (imagem do carro no hero)
- card-pick: `0 10px 30px rgba(22,64,184,.10)` (card do laudo)
- pack-hot: `0 20px 50px rgba(11,31,58,.30)` (pacote em destaque)
- modal: `0 30px 80px rgba(0,0,0,.2)`
- card-vehicle: `rgba(0,0,0,.04) 0 0 0 1px, rgba(22,64,184,.10) 0 6px 14px 0, rgba(0,0,0,.08) 0 12px 28px -8px`
- dropdown / card destacado: `rgba(0,0,0,.02) 0 0 0 1px, rgba(0,0,0,.04) 0 2px 6px 0, rgba(0,0,0,.1) 0 4px 8px 0`
- segmented-selected: `rgba(0,0,0,.08) 0 1px 4px`
- shell-mobile: `0 0 40px rgba(0,0,0,.06)`
- side-panel: `0 0 40px rgba(0,0,0,.14)`

## Alturas

Botão primário 48px (50px no CTA de consulta e compra); botões médios 44px; pequenos 40–42px; input de busca 52px; inputs do onboarding 50px; input de placa 64px (28px/700, letter-spacing .14em, borda 2px --ink, raio 10); chips 36–38px; abas embaixo 74px; alvo mínimo 44px.

## Espaçamento

Padding lateral de tela 22px (mobile). Gaps usados: 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32. Painel desktop: padding 28px 36px 40px, gap 18px vertical e 32px entre colunas.

## Interações

- **Active:** `transform: scale(0.96)` (0.98 em linhas grandes).
- **Foco:** `outline: 2px solid --primary; outline-offset: 2px` em botões; inputs com borda --primary + `box-shadow: 0 0 0 1px --primary`.
- **Hover "água"** (botões outline e chips, só em dispositivos com hover): um círculo `--primary` sobe de baixo (`top: 115% → -70%`, 0.7s `cubic-bezier(.3,.7,.25,1)`) e o texto vira branco em .4s. Variante clara (`[data-water="light"]`) sobe branco e o texto vira `--band`. CSS de referência no `<helmet>` do protótipo.
- **Barra de rota:** 3px no topo, trilho --primary-tint, segmento --primary com animação `qrbar` 1.1s.
- **Skeleton:** blocos #ececec com `qrsk` 1.3s (opacidade 1 → .45 → 1).
- **Pull to refresh** no painel (mobile): spinner circular branco sobre a faixa.
- **Contagem da km** ao abrir o painel: 0 → valor em 1.3s, ease-out quártico.
- **Spinner** de botão: 18px, borda 2.5px branca 35%, topo branco, `qrspin` .8s.

## Componentes {#componentes}

Button (primary, outline, ghost, text, danger-text, icon-round 40/42/52), Input, Select (ver `reference/QR Select.dc.html`), DatePicker (ver `reference/QR DatePicker.dc.html`), FilterPill (borda 2px --primary quando ativo, peso 600), StatusBadge (none/ok/warn/over), ProgressBar (4px lista, 6px tabela/detalhe), StatTile (vencido/atenção/em dia), Card, VehicleCard, GarageSwitcher (pills 48px com ícone do carro/moto), Sheet, SidePanel, Toast (topo, centralizado, até 448px), Skeleton, Segmented, RadioCard (dot: borda 2px #c1c1c1; selecionado 6px --primary), PlateInput, PlateTag (borda 1.5–2px --ink, letter-spacing .08–.12em), EmptyState, AdSlot, SideNav (completa 248px e trilho 88px), BottomTabs.

## Assets

`reference/brand/`: `icone.png` (ícone do app), `logo-horizontal.png` (lateral desktop), `logo-header-petroleo.png` (faixa do painel), `logo-branca-fundo-petroleo.png`, `logo-preta.png`, `icone-carro.png`, `icone-moto.png`. Ícones de interface: paths SVG 24×24, traço 1.8–2.4, `stroke-linecap/linejoin: round` (ver TAB_ICONS e catálogo).
