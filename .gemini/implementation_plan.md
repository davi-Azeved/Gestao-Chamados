# Implementação de Novas Funcionalidades (NSG Engenharia)

Este plano detalha como as 6 novas funcionalidades serão integradas ao sistema.

## 1. Chamados Vencidos (últimos 20 dias)
**O que será feito:** 
- No arquivo `src/utils/excelParser.js`, a lógica de cálculo da flag `_vencido` será alterada para que apenas chamados com prazo finalizado nos **últimos 20 dias** sejam contabilizados como vencidos.
- Em `DashboardPage.jsx` e `ImportSummaryModal.jsx`, os rótulos de "Chamados Vencidos" serão atualizados para explicitar "Vencidos (últimos 20 dias)".

## 2. Resumo por Base Regional (expansível por Agência)
**O que será feito em `DashboardPage.jsx`:**
- A tabela atual de "Resumo por Base Regional" será refatorada.
- Adicionaremos a possibilidade de expandir cada linha de base (com um ícone chevron). 
- Ao expandir, renderizaremos uma sub-tabela listando as agências daquela base, a quantidade de chamados na agência e a porcentagem que essa agência representa do total de chamados da base. As linhas iniciarão recolhidas.

## 3. Filtro por Status Inicia com Seções Recolhidas
**O que será feito em `ChamadosPage.jsx`:**
- O componente `BaseSection` já possui um estado `collapsed`.
- Modificaremos a inicialização desse estado para que, se houver um `filterStatus` ativo diferente de `'all'`, ele inicie recolhido (`true`).
- No header do `BaseSection`, quando a seção estiver recolhida e houver um filtro de status ativo, adicionaremos a exibição da contagem total e *badges* da distribuição de status na respectiva base para um resumo *inline*.

## 4. Filtro Global por Base no Dashboard e Gráficos
**O que será feito:**
- Atualizar a `useChamadosStore` para incluir um estado `globalBaseFilter` (padrão: `'Todas as Bases'`).
- A função `getStats()` na store usará esse filtro para restringir os KPIs, totalizadores e arrays de gráfico apenas aos dados da base selecionada.
- Em `DashboardPage.jsx` e `GraficosPage.jsx`, adicionaremos um seletor no topo que controla e destaca visualmente a base ativa.
- Em `DashboardPage.jsx`, quando uma base estiver selecionada, exibiremos cards extras (Top 3 Serviços, Agência com mais chamados, e Agência com mais vencidos). A tabela de "Resumo por Base Regional" será modificada para exibir apenas as agências da base filtrada (sem precisar expandir, pois só há uma base selecionada).

## 5. Comparativo entre Planilhas (Nova Tela)
**O que será feito:**
- Criação de `src/pages/ComparativoPage.jsx`.
- Esta tela gerenciará seu próprio estado de upload, importando `parseExcel`. Permitirá carregar "Planilha A" e "Planilha B" lado a lado.
- Após processamento simultâneo, compararemos os dados agrupando os chamados pelo `_numero`.
- Exibiremos:
  - Resumo Geral (Total, Delta, Vencidos, Valor).
  - Tabela por Base comparando quantidades.
  - Tabela por Status comparando quantidades.
  - Listas roláveis de Chamados Novos, Resolvidos, Piorados e Avançados.
- Integração da página no menu lateral (`Sidebar.jsx`) e sistema de rotas (`App.jsx`).
- Suporte à exportação para PDF (`jsPDF`) e Excel (`SheetJS`).

## 6. Linha do Tempo / Calendário (Nova Tela)
**O que será feito:**
- Criação de `src/pages/TimelinePage.jsx`.
- Utilizaremos os dados da `store` atual.
- A tela exibirá um calendário customizado construído usando Grid layout. Cada célula representará um dia, com badges mostrando o volume de chamados baseados na coluna `Dt. Abertura`.
- Será adicionada interatividade: clicar em um dia abre um painel lateral (`side-panel`) exibindo a lista completa dos chamados abertos naquele dia.
- Abaixo do calendário, será utilizado o Recharts para traçar um gráfico de linha diária (`LineChart`) evidenciando a evolução de aberturas no mês.
- Integração do roteamento `/timeline` no menu `Sidebar.jsx` e `App.jsx`.

## User Review Required
> [!IMPORTANT]
> - A regra padrão de "vencido" vai ser limitada **rigidamente** a 20 dias atrás. Os vencidos há mais de 21 dias aparecerão nos dashboards e cálculos com a flag `_vencido = false` (sendo tratados como chamados em andamento). Por favor, confirme se é exatamente esta a intenção.
> - Se você aprovar este plano, começarei a implementação das 6 modificações. As dependências (recharts, jspdf, sheetjs) parecem já existir. Adicionarei bibliotecas de data (como `date-fns`) se necessário, mas vou tentar manter a lógica com Date nativa se possível.
