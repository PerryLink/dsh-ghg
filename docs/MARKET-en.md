# Electricity GHG (Scope 2)

Turn a full year of electricity bills into Scope 2 location-based tCO2e locally and offline — ingest CSVs or text-layer PDFs, apply public or versioned custom grid factors, recalculate every row, and export a 3-sheet audit workpaper plus a 4-sheet partial ESRS E1 pack.

![dsh-ghg quickstart output](assets/quickstart.png)

## Who It Is For

- ESG, EHS, and finance teams compiling annual electricity ledgers across facilities for Scope 2 location-based GHG accounting.
- Analysts who need row-by-row recalculation verification and 12-month period coverage checks before closing a reporting year.
- Teams producing structured 3-sheet Excel workpapers (Facilities / Activities / Emissions) and 4-sheet partial ESRS E1 summary workbooks.

## Key Capabilities

- **Strict Electricity Ingestion (CSV & Text-Layer PDF)**: `ghg_ingest` validates `date`/`month` and `kwh` columns up to 50,000 rows, rejecting `MWh`, blanks, and non-finite numbers while recording `evidence_sha256`; `ghg_ingest_pdf` extracts text layers via `pdfjs-dist` without OCR.
- **Built-In & Versioned Grid Factors**: Ships with public reference factor `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) and supports custom regional factors via `ghg_factor_import` and `ghg_match_factor`.
- **Row-Level Recalculation**: `ghg_verify_row` recomputes every line against its bound factor, promoting zero-diff rows to `verified` and flagging discrepancies with `mismatches`, `recalc_diff`, and `E_GHG_RECALC_MISMATCH`.
- **Workpaper & Partial ESRS E1 Exports**: `ghg_export_workpaper` outputs a 3-sheet `.xlsx` workpaper, `ghg_export_esrs_pack` outputs a 4-sheet partial ESRS E1 pack, and `ghg_export_esrs` outputs a CSV summary; also includes `ghg_period_coverage` and 15-category `ghg_scope3_summary`.

![dsh-ghg workflow diagram](assets/dsh-ghg-flow-v5-light.svg)

## Try This First After Install

> I have a full-year electricity ledger — convert it into Scope 2 emissions, verify every row, and export the workpaper and ESRS E1 summary.

*(Bundled sample: `samples/quickstart/input/electricity-2026.csv`, ready to run out of the box.)*

## Safety & Scope Boundaries

- **100% Offline Local Execution**: Zero network calls, zero model calls, zero telemetry; input bills stay read-only and all exports are guarded by `safeExportPath`.
- **Strict Validation, No Silent Guessing**: Fails explicitly on `MWh`, blank/non-finite values, or scanned image PDFs rather than silently converting or running OCR.
- **Non-Assurance Alpha Scope**: Validated on public synthetic fixtures with a public reference factor; ESRS E1 covers Scope 2 only (unimported Scope 1/3 marked `not in boundary`) and does not replace accredited third-party assurance.
