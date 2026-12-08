# Telas e comportamento

Referência navegável: `reference/QueroRevisar v14.dc.html` (redesenho de 08/12/2026, só desktop). Textos devem ser copiados de lá; onde a v14 não tem a tela ou o texto (onboarding, sheets, celular, conta sem consultas), vale `reference/QueroRevisar v7 responsivo.dc.html`. Abaixo, estrutura, layout e regras que o código precisa seguir, incluindo a adaptação para celular decidida com o dono (a v14 não desenha celular).

## Breakpoints {#shell}

| Faixa               | Navegação                                                                                                                                                                                                                  | Conteúdo                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| < 768px (celular)   | barra de 56px no topo (logo, seletor de veículo, avatar) e título da página; 4 abas fixas embaixo (74px): Visão geral, Manutenção, Histórico, Conta. "Registrar troca" fixo acima das abas na Visão geral                  | uma coluna, padding lateral 16px                                  |
| 768–1099px (tablet) | trilho lateral de 88px (ícone do app, itens com ícone e rótulo de 11.5px, contador de Manutenção) e o cabeçalho de 64px                                                                                                    | largura toda, padding 28px                                        |
| ≥ 1100px (desktop)  | lateral de 248px da v14: logo, grupos "Meu carro" (Visão geral, Manutenção com contador, Histórico), "Antes de comprar" (Consultar placa, só com consultas ligadas) e "Conta"; rodapé com avatar, nome, plano e botão Sair | até 1400px centralizado (com o cabeçalho), padding 28px, gap 20px |

- Cabeçalho (≥768): sticky, 64px, fundo `--page` com 92% e desfoque: título da página, seletor de veículo (lista dos veículos e "Adicionar veículo") e "Registrar troca". O sino e a busca da v14 ficam escondidos até existirem notificações e busca.
- Item da conta: "Plano e créditos" com consultas ligadas, "Conta" sem elas.
- Modais (Registrar troca, item, Corrigir km, Completar o carro e os demais sheets): no celular, bottom sheet (detalhe do item em tela cheia); a partir de 768px, **diálogo central** de 520px (560px no item), raio 22, fundo `--scrim-modal` com desfoque de 3px.

## Visão geral {#painel}

Ordem igual no desktop e no celular: aviso "Salve seus registros" (anônimo com registros) → banner "{n} itens ainda sem registro" (itens principais) com "Completar agora" → hero azul-marinho → "Próximas paradas na estrada" → grade de cards → banner "Vai comprar um usado? Confira a placa antes." (só com consultas).

- **Hero:** imagem do carro ou da moto (`icone-carro`/`icone-moto`), "{marca} {modelo} {ano}" em Archivo, placa Mercosul só se o veículo tiver placa, "{Km estimada hoje | Km confirmada hoje | Km atual} · média de N km/mês", hodômetro de 6 dígitos (último claro), "Está certo" (vira "Confirmada ✓" quando a km foi informada hoje) e "Corrigir km". Medidor "Saúde do carro" (ou "da moto") com arcos em dia/atenção/vencido/sem registro e legenda que abre Manutenção filtrada. No celular o medidor vai para baixo, em largura total.
- **Estrada:** até 5 paradas por km (itens em dia ou atenção com vencimento à frente, agrupados pelo mesmo km). Horizontal a partir de 768px (rótulos alternando em cima e embaixo); **vertical no celular** (faixa de 44px à esquerda, uma parada por linha). Pílula vermelha "{item} vencido" ou "{n} itens vencidos".
- **Cards:** `repeat(auto-fit, minmax(min(300px,100%),1fr))`: "Precisa de atenção" (até 3, barra de 8px, "Registrar"), "Gasto em {ano}" (some sem trocas no ano; até 4 categorias), coluna com "Tabela FIPE do seu {modelo}" (valor, variação e gráfico dos últimos meses quando há 2 ou mais) e "Dica do QueroRevisar" (setas só com mais de uma dica).

## Manutenção {#itens}

Segmented com contadores (Todos, Precisa de atenção, Em dia, Sem registro), legenda "Intervalos do plano {marca} · km estimada N" e busca "Buscar item". Uma tabela agrupada por categoria (≥768): Item | Situação | Progresso (6px) | Última troca ("{km} km · mmm/aa") | Status | "Registrar". No celular, linhas com nome e selo, situação e barra. A linha abre o diálogo do item; "Registrar" abre o registro com o item marcado. Slot de anúncio in-feed no plano grátis, depois da tabela.

## Detalhe do item

Diálogo: título, selo, "{categoria} · {fonte}", descrição, caixa com a situação, barra e "Trocado em X km / Vence em Y km", "Trocas registradas" (data · onde, km · custo) e "Registrar troca"; "Ver peças compatíveis" com a flag.

## Histórico

Faixa com os 12 meses do ano (barra proporcional ao gasto; clique filtra o mês, segundo clique limpa; rolagem horizontal no celular). Busca. Um card com as pílulas Todas, No mecânico, Em casa, Com custo, "Trocas N" e "Gasto informado", e a tabela Data | Item (marca e veículo embaixo) | Onde (selo) | Km | Custo; lista no celular. O seletor com "Todos os veículos" aparece só com mais de um veículo. Plano grátis: aviso dos 12 meses e item patrocinado depois do 2º registro.

## Conta (Plano e créditos)

Com consultas ligadas: hero "Seu saldo" (fichas, o que o saldo paga, "Quanto custa cada consulta") e "Recarregue seus créditos" (4 pacotes, o de 12 em destaque e pré-selecionado; "Pagar R$ X com Pix" abre a compra no pacote escolhido). Sempre: "Seu plano" (Grátis e Premium com os benefícios e a assinatura mensal ou anual; o valor "R$ 9,80" só com consultas), depois perfil ou "Você está usando sem conta", Veículos, Veículos anteriores, alertas, instalar, exportar e excluir conta, e o slot 300×250 no plano grátis.

## Login

Duas colunas a partir de 768px (formulário | painel `--primary-tint` com o carro e "Seu carro em dia, sem planilha"); só o formulário no celular. "Bem-vindo de volta". Com Google ou Apple ligados, os botões e "Entrar com e-mail", que abre o formulário; sem eles, o formulário aparece direto. Termos, "Não tem conta? Criar conta" e "Continuar sem conta".

## Consultas

Página da navegação (não mais painel). Hero azul-marinho com a placa Mercosul grande, "Outro veículo | Meu {modelo}", CTA amarelo "Consultar por N créditos" e o "Exemplo de laudo" (escondido no celular); erro de placa embaixo do campo. "Escolha o que consultar" (laudo grande + os 5 cards com ícone), "O que o vendedor nem sempre conta" e "Consultas anteriores". O resultado vem no card com borda azul (placa, modelo, "{produto} · {data}", resumo, células e PDF do laudo).

## Onboarding

Boas-vindas → formulário "Qual é o seu veículo?": tipo (carro/moto), marca, modelo, ano, km atual. Aviso do plano do fabricante quando existir. Conteúdo até 560px centralizado em telas grandes. Substituir veículo mostra o aviso "Este veículo vai substituir o {modelo}…".

## Sheets

Registrar troca, Atualizar km ("Está certo" para confirmar a estimativa), Gerenciar veículo (vendido/trocado, substituir, excluir), Vendido, Excluir, Paywall (títulos "Mais de um veículo" ou "Use sem anúncios"), Sair, Peças compatíveis, **Comprar créditos** (pacotes em RadioCard, Pix | Cartão, "Pagar R$ X com Pix" / "no cartão"; ao escolher Pix, mostrar QR code, copia e cola e tempo de expiração; aprovado → toast "N créditos adicionados").

## Estados globais

- Carregamento: barra de rota no topo + skeleton da tela.
- Offline: indicador discreto; escritas vão para a fila.
- Erros de validação: toast vermelho com o texto exato.
- Nova versão do PWA: aviso com "Atualizar".
