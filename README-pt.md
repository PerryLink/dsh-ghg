# dsh-ghg

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | Português | [हिन्दी](README-hi.md)

Plugin offline de contabilidade de emissões GEE de eletricidade Escopo 2 para DeepSeek Harness (DSH). Ingere CSVs de eletricidade e PDFs com camada de texto, calcula emissões tCO2e baseadas em localização, verifica cada linha, checa cobertura de 12 meses e exporta planilhas de 3 abas e pacotes parciais ESRS E1 de 4 abas localmente.

![dsh-ghg tool card](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Visão geral

`dsh-ghg` registra 13 ferramentas offline (`ghg_*`) cobrindo importação de limites de instalações, ingestão de CSV (até 50.000 linhas) e PDF com camada de texto (`pdfjs-dist`, sem OCR), cálculo de emissões baseadas em localização (`kWh × factor_value_kg_per_kwh ÷ 1000`) usando o fator público integrado `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) ou fatores versionados personalizados, verificação de recálculo linha por linha, planilhas `.xlsx` de 3 abas, pacotes parciais ESRS E1 de 4 abas, verificação de cobertura mensal anual e agregação de Escopo 3 nas 15 categorias do GHG Protocol. Atualmente em `alpha` com conjuntos sintéticos públicos.

## Início rápido

1. Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Compile e execute a verificação sintética de início rápido incluída (espera `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Chame `ghg_facility_import`, `ghg_ingest` (ou `ghg_ingest_pdf`), `ghg_calculate` e `ghg_verify_row`, e depois exporte sua planilha ou pacote parcial ESRS E1.

![dsh-ghg quickstart output](docs/assets/quickstart.png)

## Recursos principais

- **Ingestão estrita de atividade elétrica**: `ghg_ingest` valida cabeçalhos `date`/`month` + `kwh`, larguras de coluna e limite de 50.000 linhas, rejeitando `MWh` e valores vazios/não finitos enquanto gera hash dos originais (`evidence_sha256`); `ghg_ingest_pdf` extrai linhas de texto via `pdfjs-dist`.
- **Fatores de emissão padrão e versionados**: Traz o fator público de referência `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) e suporta fatores personalizados via `ghg_factor_import` e `ghg_match_factor`.
- **Verificação em nível de linha**: `ghg_verify_row` recalcula cada linha contra seu fator salvo, promovendo linhas sem diferença para `verified` e sinalizando divergências com `E_GHG_RECALC_MISMATCH`.
- **Exportações de planilha e ESRS E1 parcial**: `ghg_export_workpaper` gera `.xlsx` de 3 abas (Facilities / Activities / Emissions); `ghg_export_esrs_pack` gera planilha parcial ESRS E1 de 4 abas; `ghg_export_esrs` gera resumo CSV.
- **Cobertura e agregação de Escopo 3**: `ghg_period_coverage` informa cobertura de 12 meses e meses faltantes; `ghg_scope3_summary` agrega as 15 categorias do GHG Protocol destacando `issues` fora de faixa ou negativos.

## Como funciona

![dsh-ghg workflow diagram](docs/assets/dsh-ghg-flow-v5-light.svg)

O estado é persistido no domínio local `ghg` (v1) em 5 tabelas (`facilities`, `activities`, `lines`, `factors`, `scopes`). Atividades ingeridas são convertidas para tCO2e, verificadas linha por linha e exportadas em `<data root>/exports/` sob proteção tripla `safeExportPath`. Zero chamadas de rede ou a modelos ocorrem, e os arquivos originais permanecem intocados.

## Comandos, ferramentas e interface

Este plugin registra 13 ferramentas `ghg_*` (R0 somente leitura, R1 escrita local) e não adiciona Web UI personalizada nem comandos barra:

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Importa metadados de limite de instalação (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingere CSVs de eletricidade ou PDFs com camada de texto (sem OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Consulta fator ativo da rede ou importa fatores personalizados versionados |
| `ghg_scope_import` | R1 | Importa valores públicos/sintéticos de Escopo 1/3 para pacotes ESRS parciais |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calcula linhas tCO2e e verifica cada linha (estado `verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Exporta planilha de 3 abas, CSV ESRS E1 e pacote parcial ESRS E1 de 4 abas |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Verifica cobertura de 12 meses e agrega dados de Escopo 3 em 15 categorias |

Veja [docs/configuration.md](docs/configuration.md) para detalhes completos das ferramentas, tabelas de armazenamento e códigos de erro.

## Configuração

Nenhuma chave Schemastery `Config` é definida; configure a raiz de armazenamento local por variável de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Raiz local de dados e `exports/` (usa `cwd` se ambas estiverem vazias) |

Veja [docs/configuration.md](docs/configuration.md) para parâmetros, tabelas e códigos de erro.

## Limites de segurança, permissões e limitações conhecidas

- **Somente offline**: Zero requisições de rede, zero chamadas a modelos, zero telemetria; arquivos CSV/JSON/PDF de entrada são somente leitura e exportações são protegidas por `safeExportPath` (`E_GHG_PATH_INVALID` / `E_GHG_PATH_NOT_ALLOWED`).
- **Análise estrita**: Recusa `MWh`, vazios, números não finitos (`E_GHG_UNIT_MISMATCH`), colunas malformadas ou >50.000 linhas (`E_GHG_BILL_INCOMPLETE`); `ghg_ingest_pdf` não faz OCR em PDFs digitalizados.
- **Escopo alpha e sem asseguração**: Validado apenas em conjuntos públicos/sintéticos; ESRS E1 cobre Escopo 2 (Escopo 1/3 não importados marcados como `not in boundary`) e não substitui asseguração de terceiros nem reportes regulatórios formais.

## Compatibilidade

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **5,610** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-ghg); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

Dependências de runtime: `fflate`, `pdfjs-dist`, `zod`. Requer serviços de host `tools` e `storageDomain`.

## Extensões e uso avançado

- **Inventário anual multiunidade**: Atribua valores únicos `facility_id` (`[A-Za-z0-9._-]`) por planta e execute `ghg_period_coverage` para detectar meses faltantes antes do fechamento do ano-base.
- **Fatores regionais de rede**: Importe fatores oficiais regionais com `ghg_factor_import` e informe o `factor_id` versionado em `ghg_calculate`.

## Perguntas frequentes

**O `ghg_ingest` converte automaticamente MWh para kWh?**
Não. Ele falha explicitamente com `E_GHG_UNIT_MISMATCH` em vez de adivinhar unidades; converta as quantidades para valores em kWh antes.

**Ele consegue ler contas de energia digitalizadas em PDF?**
Não. `ghg_ingest_pdf` extrai apenas camadas de texto incorporadas e não inclui OCR; exporte ou transcreva primeiro para um CSV `date,kwh`.

**O pacote ESRS E1 exportado está pronto para asseguração formal ou entrega regulatória?**
Não. Esta é uma ferramenta `alpha` de papéis de trabalho de pré-inventário cobrindo Escopo 2 com fatores públicos de referência e não substitui asseguração credenciada.

## Ecossistema e interoperabilidade

`dsh-ghg` é o plugin de contabilidade de carbono Escopo 2 na suíte DSH da PerryLink, combinando-se com `dsh-excel-reconcile`, `dsh-deliverables` e `dsh-audit-log`. Explore o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Distribuído sob a licença [Apache-2.0](LICENSE). Plugin comunitário, não afiliado à DeepSeek.

<!-- automd:footer -->
