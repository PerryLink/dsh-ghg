# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin offline de contabilidade de emissões de GEE de Escopo 2 (eletricidade) para o DeepSeek Harness (DSH). Ingere arquivos CSV e PDFs com camada de texto, calcula emissões em tCO2e baseadas em localização, verifica cada linha, checa a cobertura de 12 meses e exporta papéis de trabalho de 3 abas e pacotes parciais ESRS E1 de 4 abas localmente.

![Cartão de ferramentas dsh-ghg](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Visão geral

`dsh-ghg` registra 13 ferramentas offline (`ghg_*`) cobrindo importação de limites de instalações, ingestão de CSV (até 50.000 linhas) e PDF de texto (`pdfjs-dist`, sem OCR), cálculo baseado em localização (`kWh × factor_value_kg_per_kwh ÷ 1000`) com o fator público de referência `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) ou fatores customizados versionados, verificação linha a linha, papéis de trabalho `.xlsx` de 3 abas, pastas parciais ESRS E1 de 4 abas, cobertura mensal anual e agregação de Escopo 3 em 15 categorias do GHG Protocol. Atualmente em fase `alpha` com fixtures sintéticos públicos.

## Início rápido

1. Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Compile e execute a verificação rápida incluída (espera `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Chame `ghg_facility_import`, `ghg_ingest` (ou `ghg_ingest_pdf`), `ghg_calculate` e `ghg_verify_row` e depois exporte o papel de trabalho ou pacote parcial ESRS E1 (amostra incluída: `samples/quickstart/input/electricity-2026.csv`).

![Saída rápida do dsh-ghg](docs/assets/quickstart.png)

## Principais recursos

- **Ingestão estrita de atividade elétrica**: `ghg_ingest` valida cabeçalhos `date`/`month` + `kwh` e o limite de 50.000 linhas, rejeitando `MWh` e valores vazios ou não finitos enquanto gera `evidence_sha256`; `ghg_ingest_pdf` extrai texto com `pdfjs-dist`.
- **Fatores de emissão padrão e versionados**: Inclui o fator público `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) e suporta fatores customizados via `ghg_factor_import` e `ghg_match_factor`.
- **Verificação linha a linha**: `ghg_verify_row` recalcula cada linha com seu fator vinculado, marca linhas sem divergência como `verified` e aponta divergências com `E_GHG_RECALC_MISMATCH`.
- **Exportação de papel de trabalho e ESRS E1 parcial**: `ghg_export_workpaper` gera `.xlsx` de 3 abas; `ghg_export_esrs_pack` gera pasta parcial ESRS E1 de 4 abas; `ghg_export_esrs` gera resumo CSV.
- **Cobertura e resumo de Escopo 3**: `ghg_period_coverage` verifica cobertura de 12 meses e meses ausentes; `ghg_scope3_summary` agrega as 15 categorias do GHG Protocol sinalizando `issues`.

## Como funciona

![Diagrama de fluxo dsh-ghg](docs/assets/dsh-ghg-flow-v5-light.svg)

O estado fica persistido no domínio local `ghg` (v1) em 5 tabelas (`facilities`, `activities`, `lines`, `factors`, `scopes`). Após cálculo e verificação linha a linha, as exportações vão para `<raiz de dados>/exports/` sob proteção de `safeExportPath`. Zero rede ou chamadas de modelo; arquivos originais permanecem intactos.

## Comandos, ferramentas e interface

Registra 13 ferramentas `ghg_*` (R0 somente leitura, R1 escrita local), sem Web UI ou comandos de barra:

| Ferramenta | Nível de risco | Finalidade |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Importar metadados de instalações (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingerir CSV de eletricidade ou PDF de texto (sem OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Consultar fator ativo ou importar fatores customizados versionados |
| `ghg_scope_import` | R1 | Importar valores públicos/sintéticos de Escopo 1/3 para pacotes ESRS parciais |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calcular linhas tCO2e e verificar cada linha (`verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Exportar papel de trabalho de 3 abas, CSV ESRS E1 e pacote parcial de 4 abas |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Checar cobertura de 12 meses e agregar Escopo 3 em 15 categorias |

Veja detalhes completos e códigos de erro em [docs/configuration.md](docs/configuration.md).

## Configuração

Sem chaves Schemastery `Config`; defina a raiz local por variável de ambiente:

| Variável de ambiente | Padrão | Descrição |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Raiz local de dados e `exports/` (usa `cwd` se ambas ausentes) |

Consulte [docs/configuration.md](docs/configuration.md) para detalhes.

## Limites de segurança, permissões e limitações conhecidas

- **Somente offline**: Zero requisições de rede, chamadas de modelo ou telemetria; arquivos originais são somente leitura e exportações são protegidas por `safeExportPath`.
- **Validação estrita**: Recusa `MWh`, vazios ou números não finitos (`E_GHG_UNIT_MISMATCH`) e mais de 50.000 linhas (`E_GHG_BILL_INCOMPLETE`); `ghg_ingest_pdf` não faz OCR em PDFs digitalizados.
- **Escopo Alpha e sem asseguração**: Validado apenas em fixtures sintéticos públicos; ESRS E1 cobre Escopo 2 (Escopo 1/3 não importado marcado como `not in boundary`) e não substitui auditoria externa.

## Compatibilidade

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo PTC padrão do `0.4.1-alpha.1`) · License: Apache-2.0

Dependências em tempo de execução: `fflate`, `pdfjs-dist`, `zod`. Requer serviços `tools` e `storageDomain`.

## Extensões e uso avançado

- **Inventário anual multiunidade**: Atribua um `facility_id` único (`[A-Za-z0-9._-]`) por planta e use `ghg_period_coverage` para detectar meses faltantes.
- **Fatores regionais**: Importe fatores oficiais com `ghg_factor_import` e informe o `factor_id` em `ghg_calculate`.

## Perguntas frequentes

**`ghg_ingest` converte automaticamente MWh para kWh?**
Não. Retorna `E_GHG_UNIT_MISMATCH` em vez de supor unidades; converta primeiro para kWh.

**Ele lê faturas de energia em PDF digitalizadas?**
Não. `ghg_ingest_pdf` extrai apenas texto embutido e não inclui OCR; converta faturas digitalizadas para CSV `date,kwh`.

**O pacote ESRS E1 exportado está pronto para divulgação regulatória formal ou asseguração?**
Não. É uma ferramenta `alpha` de pré-inventário para Escopo 2 com fatores públicos de referência e não substitui asseguração credenciada.

## Ecossistema e interoperabilidade

`dsh-ghg` integra o ecossistema PerryLink DSH e combina com `dsh-excel-reconcile`, `dsh-deliverables` e `dsh-audit-log`. Veja o catálogo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run check
```

Distribuído sob licença [Apache-2.0](LICENSE). Plugin comunitário, sem afiliação com a DeepSeek.
