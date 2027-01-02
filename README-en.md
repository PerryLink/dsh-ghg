# dsh-ghg

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline Scope 2 electricity GHG accounting plugin for DeepSeek Harness (DSH). Ingests electricity CSVs and text-layer PDFs, calculates location-based tCO2e emissions, verifies every row, checks 12-month coverage, and exports 3-sheet workpapers and 4-sheet partial ESRS E1 packs locally.

![dsh-ghg tool card](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Overview

`dsh-ghg` registers 13 offline tools (`ghg_*`) covering facility boundary import, CSV (up to 50,000 rows) and text-layer PDF (`pdfjs-dist`, no OCR) ingestion, location-based emission calculation (`kWh × factor_value_kg_per_kwh ÷ 1000`) using the built-in public reference factor `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) or custom versioned factors, row-by-row recalculation verification, 3-sheet `.xlsx` workpapers, 4-sheet partial ESRS E1 workbooks, annual monthly coverage checks, and GHG Protocol 15-category Scope 3 rollups. Currently in `alpha` with public synthetic fixtures.

## Quick Start

1. Install the plugin in your DSH profile:

```bash
dsh plugin --profile <name> add dsh-ghg
```

### Try this first after install

> 我有一份全年电费台账，帮我折算成范围二排放，逐行复算后导出底稿和 ESRS E1 摘要。

*(Bundled sample: `samples/quickstart/input/electricity-2026.csv`)*


2. Build and run the bundled synthetic quickstart check (expects `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Call `ghg_facility_import`, `ghg_ingest` (or `ghg_ingest_pdf`), `ghg_calculate`, and `ghg_verify_row`, then export your workpaper or partial ESRS E1 pack.

![dsh-ghg quickstart output](docs/assets/quickstart.png)

## Core Capabilities

- **Strict Electricity Activity Ingestion**: `ghg_ingest` validates `date`/`month` + `kwh` headers, column widths, and the 50,000-row cap, rejecting `MWh` and blank/non-finite values while hashing originals (`evidence_sha256`); `ghg_ingest_pdf` extracts text-layer rows via `pdfjs-dist`.
- **Default & Versioned Emission Factors**: Ships with public reference factor `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) and supports custom factors via `ghg_factor_import` and `ghg_match_factor`.
- **Row-Level Verification**: `ghg_verify_row` recalculates every line against its stored factor, promoting zero-diff rows to `verified` and flagging discrepancies with `E_GHG_RECALC_MISMATCH`.
- **Workpaper & Partial ESRS E1 Exports**: `ghg_export_workpaper` outputs a 3-sheet `.xlsx` (Facilities / Activities / Emissions); `ghg_export_esrs_pack` outputs a 4-sheet partial ESRS E1 workbook; `ghg_export_esrs` outputs a CSV summary.
- **Coverage & Scope 3 Rollups**: `ghg_period_coverage` reports 12-month coverage and missing months; `ghg_scope3_summary` aggregates across 15 GHG Protocol categories while surfacing out-of-range or negative `issues`.

## How It Works

![dsh-ghg workflow diagram](docs/assets/dsh-ghg-flow-v5-light.svg)

State is persisted in the local `ghg` (v1) storage domain across 5 tables (`facilities`, `activities`, `lines`, `factors`, `scopes`). Ingested activities are converted to tCO2e, verified row by row, and exported into `<data root>/exports/` under `safeExportPath` triple-check guards. Zero network or model calls occur, and original files remain untouched.

## Commands, Tools & UI

This plugin registers 13 `ghg_*` tools (R0 read-only, R1 local write) and no custom Web UI or slash commands:

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Import facility boundary metadata (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingest electricity CSVs or text-layer PDFs (no OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Query active grid factor or import versioned custom factors |
| `ghg_scope_import` | R1 | Import public/synthetic Scope 1/3 figures for partial ESRS packs |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calculate tCO2e lines and verify every row (`verified` state) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Export 3-sheet workpaper, ESRS E1 CSV, and 4-sheet partial ESRS E1 pack |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Check 12-month coverage and aggregate 15-category Scope 3 data |

See [docs/configuration.md](docs/configuration.md) for full tool details, storage tables, and error codes.

## Configuration

No Schemastery `Config` keys are defined; configure the local storage root via environment variable:

| Environment Variable | Default | Description |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Local data and `exports/` root (falls back to `cwd` if both unset) |

See [docs/configuration.md](docs/configuration.md) for parameters, tables, and error codes.

## Security Boundaries, Permissions & Known Limitations

- **Offline Only**: Zero network requests, zero model calls, zero telemetry; input CSV/JSON/PDF files are read-only, and exports are guarded by `safeExportPath` (`E_GHG_PATH_INVALID` / `E_GHG_PATH_NOT_ALLOWED`).
- **Strict Parsing**: Refuses `MWh`, blanks, non-finite numbers (`E_GHG_UNIT_MISMATCH`), malformed columns, or >50,000 rows (`E_GHG_BILL_INCOMPLETE`); `ghg_ingest_pdf` does not perform OCR on scanned PDFs.
- **Alpha & Non-Assurance Scope**: Validated on public/synthetic fixtures only; ESRS E1 covers Scope 2 (unimported Scope 1/3 marked `not in boundary`) and does not replace third-party assurance or formal disclosures.

## Compatibility

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode) · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **5,610** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-ghg); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

Runtime dependencies: `fflate`, `pdfjs-dist`, `zod`. Requires host `tools` and `storageDomain` services.

## Extensions & Advanced Usage

- **Multi-Site Annual Inventory**: Assign unique `facility_id` values (`[A-Za-z0-9._-]`) per plant and run `ghg_period_coverage` to detect missing months before closing the reporting year.
- **Regional Grid Factors**: Import official regional emission factors with `ghg_factor_import` and pass the versioned `factor_id` into `ghg_calculate`.

## FAQ

**Does `ghg_ingest` automatically convert MWh to kWh?**
No. It fails loudly with `E_GHG_UNIT_MISMATCH` rather than guessing units; convert quantities to plain kWh values first.

**Can it read scanned utility bills in PDF format?**
No. `ghg_ingest_pdf` extracts embedded text layers only and does not include OCR; export or transcribe scanned bills to a `date,kwh` CSV first.

**Is the exported ESRS E1 pack ready for formal assurance or regulatory filing?**
No. This is an `alpha` pre-inventory workpaper tool covering Scope 2 with public reference factors and does not substitute for accredited assurance.

## Ecosystem & Interoperability

`dsh-ghg` is the Scope 2 carbon accounting plugin in the PerryLink DSH suite, pairing with `dsh-excel-reconcile`, `dsh-deliverables`, and `dsh-audit-log`. Browse the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

Released under the [Apache-2.0](LICENSE) license. Community plugin, not affiliated with DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
