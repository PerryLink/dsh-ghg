# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的離線範疇二（Scope 2）碳排放核算外掛，支援電費 CSV 與文字型 PDF 入庫、公開/自訂電網係數折算、逐列複算核驗、年度月份覆蓋度統計，以及 3 頁底稿與 4 頁部分 ESRS E1 活頁簿匯出。

![dsh-ghg 工具卡片](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## 簡介

`dsh-ghg` 提供 13 個純本地碳核算工具（`ghg_*`），依「設施邊界匯入 → 電費活動入庫 → 地點係數折算 → 逐列複算 → 底稿與 ESRS E1 匯出」流程運作。支援 CSV（單批上限 50,000 列）與文字型 PDF（`pdfjs-dist`，不含 OCR）入庫，採用內建公開參考電網係數 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`）或自訂版本係數，以 `kWh × factor_value_kg_per_kwh ÷ 1000` 折算為 tCO2e，並輸出 3 頁稽核底稿、4 頁部分 ESRS E1 活頁簿、12 個月覆蓋度報告與 Scope 3 十五類彙總。目前處於公開合成範例 `alpha` 階段。

## 快速上手

1. 在 DSH profile 中安裝外掛：

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. 建置並執行隨附合成範例自檢（預期輸出 `quickstart ok`）：

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. 在對話中依序呼叫 `ghg_facility_import`、`ghg_ingest`（或 `ghg_ingest_pdf`）、`ghg_calculate`、`ghg_verify_row`，再匯出底稿或 ESRS E1 活頁簿（隨附範例：`samples/quickstart/input/electricity-2026.csv`）。

![dsh-ghg 快速上手輸出](docs/assets/quickstart.png)

## 核心能力

- **嚴格電費活動入庫（CSV / 文字型 PDF）**：`ghg_ingest` 驗證 `date`/`month` + `kwh` 表頭、欄寬與 50,000 列上限，拒絕 `MWh`、空值與非有限數並保留 `evidence_sha256`；`ghg_ingest_pdf` 使用 `pdfjs-dist` 擷取文字層。
- **地點係數與自訂版本化係數**：內建公開參考係數 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`），支援 `ghg_factor_import` 匯入自訂係數與 `ghg_match_factor` 唯讀查詢。
- **逐列複算與狀態推進**：`ghg_verify_row` 以每列綁定係數重算排放量，零差異標記為 `verified`，不一致時回傳 `mismatches`、`recalc_diff` 與 `E_GHG_RECALC_MISMATCH`。
- **底稿與部分 ESRS E1 匯出**：`ghg_export_workpaper` 匯出 3 頁 `.xlsx`；`ghg_export_esrs_pack` 匯出 4 頁部分 ESRS E1 `.xlsx`；`ghg_export_esrs` 匯出 CSV 摘要。
- **年度覆蓋度與 Scope 3 彙總**：`ghg_period_coverage` 檢查 12 個月覆蓋與缺月；`ghg_scope3_summary` 依 GHG Protocol 十五類彙總並標出異常 `issues`。

## 工作原理

![dsh-ghg 工作流程圖](docs/assets/dsh-ghg-flow-v5-light.svg)

外掛在本地儲存域 `ghg`（v1）維護 5 張資料表（`facilities`、`activities`、`lines`、`factors`、`scopes`）。入庫後依設施與報告期計算 tCO2e 明細，經 `ghg_verify_row` 逐列複算閉環，最後在 `safeExportPath` 三重路徑檢核下輸出至 `<資料根目錄>/exports/`。全程零網路、零模型呼叫，原始檔唯讀不改。

## 命令、工具與介面

外掛註冊 13 個 `ghg_*` 工具（R0 唯讀，R1 本地寫入），無獨立 Web UI 或斜線命令：

| 工具名 | 風險級別 | 作用 |
| --- | --- | --- |
| `ghg_facility_import` | R1 | 匯入設施邊界中繼資料（`id`/`name`/`site`/`region`） |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | 匯入電費 CSV 或文字型 PDF（無 OCR） |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | 查詢生效電網係數或匯入帶版本自訂係數 |
| `ghg_scope_import` | R1 | 匯入部分 ESRS 包使用的公開/合成 Scope 1/3 數值 |
| `ghg_calculate` / `ghg_verify_row` | R1 | 計算 tCO2e 明細並逐列複算核驗（標記 `verified`） |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 匯出 3 頁底稿、ESRS E1 CSV 與 4 頁部分 ESRS E1 包 |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 統計年度 12 個月覆蓋度與 Scope 3 十五類彙總 |

完整明細與錯誤碼見 [docs/configuration.md](docs/configuration.md)。

## 設定

本外掛無 Schemastery `Config` 設定項，透過環境變數控制本地儲存目錄：

| 環境變數 | 預設值 | 說明 |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | 本地資料與 `exports/` 根目錄（皆未設時回退 cwd） |

詳細參數見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **純本地離線執行**：零網路請求、零模型呼叫、零遙測；原始檔唯讀不改，匯出路徑受 `safeExportPath` 保護。
- **嚴格檢核不靜默換算**：`MWh`、空值或非有限數直接報 `E_GHG_UNIT_MISMATCH`，缺欄或逾 50,000 列報 `E_GHG_BILL_INCOMPLETE`；`ghg_ingest_pdf` 不支援掃描件 OCR。
- **非確信級、僅部分覆蓋**：目前處於 `alpha` / `partial` 階段，ESRS E1 僅涵蓋 Scope 2（未匯入的 Scope 1/3 標註 `not in boundary`），不替代第三方確信或正式揭露定稿。

## 相容性

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · License: Apache-2.0

執行期依賴為 `fflate`、`pdfjs-dist` 與 `zod`；宿主 profile 需提供 `tools` 與 `storageDomain` 服務。

## 擴充與進階

- **多廠區年度盤查**：為各廠區指定唯一 `facility_id`（`[A-Za-z0-9._-]`），分月匯入後用 `ghg_period_coverage` 檢查缺月。
- **自訂區域係數**：透過 `ghg_factor_import` 匯入官方區域電網係數，並在 `ghg_calculate` 指定 `factor_id`。

## FAQ

**電費表寫成 MWh 會自動換算成 kWh 嗎？**
不會。外掛遇到 `MWh` 或空值會直接報 `E_GHG_UNIT_MISMATCH`，請先統一換算為 kWh 後再匯入。

**掃描件 PDF 能否直接匯入？**
不能。`ghg_ingest_pdf` 僅擷取文字層、不含 OCR；掃描件請先整理為 `date,kwh` CSV。

**匯出的 ESRS E1 活頁簿能直接作為正式揭露定稿嗎？**
不能。本套件為公開合成範例驗證的 `alpha` 工具，僅提供 Scope 2 底稿與部分 ESRS E1 摘要。

## 生態與互操作

`dsh-ghg` 可與 `dsh-excel-reconcile`、`dsh-deliverables`、`dsh-audit-log` 等 PerryLink DSH 外掛搭配使用。完整清單見 [docs/family.md](docs/family.md)。

## 開發與授權

```bash
pnpm install
pnpm run check
```

依 [Apache-2.0](LICENSE) 授權條款發布。本外掛為社群作品，與 DeepSeek 官方無關。
