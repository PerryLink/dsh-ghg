# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness（DSH）向けのオフライン Scope 2（電力由来）GHG 排出量算定プラグイン。電力 CSV・テキスト層 PDF の取り込み、公開／カスタム電力排出係数の適用、行単位の再計算検証、12 か月カバレッジ確認、3 シート監査調書および 4 シート部分 ESRS E1 ワークブックの出力に対応します。

![dsh-ghg ツールカード](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## 概要

`dsh-ghg` は 13 個のオフラインツール（`ghg_*`）を登録し、拠点境界のインポート、CSV（最大 50,000 行）およびテキスト層 PDF（`pdfjs-dist`、OCR なし）の取り込み、公開参照係数 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`）またはカスタムバージョン係数によるロケーション基準算定（`kWh × factor_value_kg_per_kwh ÷ 1000`）、行単位の再計算検証、3 シート `.xlsx` 調書・4 シート部分 ESRS E1 パック出力、年間月次カバレッジ確認、GHG プロトコル Scope 3（15 カテゴリ）集計を実行します。現在は公開合成サンプルによる `alpha` 段階です。

## クイックスタート

1. DSH プロファイルにプラグインをインストールします：

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. ビルドして同梱の合成サンプル検証を実行します（`quickstart ok` を出力）：

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. `ghg_facility_import`、`ghg_ingest`（または `ghg_ingest_pdf`）、`ghg_calculate`、`ghg_verify_row` の順に呼び出し、調書または ESRS E1 パックを出力します（同梱サンプル：`samples/quickstart/input/electricity-2026.csv`）。

![dsh-ghg クイックスタート出力](docs/assets/quickstart.png)

## 主な機能

- **厳格な電力データ取り込み（CSV / テキスト層 PDF）**：`ghg_ingest` は `date`/`month` + `kwh` ヘッダーと 50,000 行上限を検証し、`MWh` や空値・非有限数を拒否して `evidence_sha256` を記録します。`ghg_ingest_pdf` は `pdfjs-dist` でテキスト層を抽出します。
- **デフォルトおよびバージョン管理された排出係数**：公開参照係数 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`）を同梱し、`ghg_factor_import` と `ghg_match_factor` でカスタム係数を管理できます。
- **行単位の再計算検証**：`ghg_verify_row` が各行の係数で再計算し、差分ゼロの行を `verified` に進め、不一致時は `mismatches`、`recalc_diff`、`E_GHG_RECALC_MISMATCH` を返します。
- **調書と部分 ESRS E1 出力**：`ghg_export_workpaper`（3 シート `.xlsx`）、`ghg_export_esrs_pack`（4 シート部分 ESRS E1 `.xlsx`）、`ghg_export_esrs`（CSV 概要）を出力します。
- **カバレッジと Scope 3 集計**：`ghg_period_coverage` が 12 か月の欠損月を検出し、`ghg_scope3_summary` が 15 カテゴリ集計と異常 `issues` を報告します。

## 動作の仕組み

![dsh-ghg ワークフロー図](docs/assets/dsh-ghg-flow-v5-light.svg)

ローカルの `ghg`（v1）ストレージドメインに 5 テーブル（`facilities`、`activities`、`lines`、`factors`、`scopes`）を保持します。取り込み・算定・行単位検証を経て、`safeExportPath` の三重ガード下で `<データルート>/exports/` に出力します。ネットワーク通信・モデル呼び出しは一切なく、元ファイルは変更されません。

## コマンド・ツール・UI

13 個の `ghg_*` ツール（R0 読み取り専用、R1 ローカル書き込み）を登録します。独自 Web UI やスラッシュコマンドはありません：

| ツール | リスクレベル | 役割 |
| --- | --- | --- |
| `ghg_facility_import` | R1 | 拠点境界メタデータ（`id`/`name`/`site`/`region`）のインポート |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | 電力 CSV またはテキスト層 PDF（OCR なし）の取り込み |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | 有効な電力係数の照会またはカスタム係数のインポート |
| `ghg_scope_import` | R1 | 部分 ESRS パック用の公開／合成 Scope 1/3 数値の取り込み |
| `ghg_calculate` / `ghg_verify_row` | R1 | tCO2e 明細の算定と行単位検証（`verified` マーク） |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 3 シート調書、ESRS E1 CSV、4 シート部分 ESRS E1 パック出力 |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 12 か月カバレッジ確認と Scope 3（15 カテゴリ）集計 |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

Schemastery `Config` キーはなく、環境変数でローカル保存先を指定します：

| 環境変数 | デフォルト | 説明 |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | ローカルデータと `exports/` のルート（未設定時は `cwd`） |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・既知の制限

- **完全オフライン実行**：ネットワーク通信・モデル呼び出し・テレメトリはゼロ。元ファイルは読み取り専用で、出力は `safeExportPath` により保護されます。
- **厳格な検証（暗黙変換なし）**：`MWh`、空値、非有限数は `E_GHG_UNIT_MISMATCH`、列不足や 50,000 行超は `E_GHG_BILL_INCOMPLETE` を返します。スキャン画像 PDF の OCR には非対応です。
- **Alpha・非保証範囲**：公開合成サンプル向けの `alpha` ツールであり、ESRS E1 は Scope 2 のみを対象とします（未取り込みの Scope 1/3 は `not in boundary`）。第三者保証や法定開示の最終版には代用できません。

## 互換性

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） · License: Apache-2.0

ランタイム依存は `fflate`、`pdfjs-dist`、`zod` です。ホストプロファイルに `tools` と `storageDomain` サービスが必要です。

## 拡張と応用

- **複数拠点の年間インベントリ**：拠点ごとに一意の `facility_id`（`[A-Za-z0-9._-]`）を割り当て、`ghg_period_coverage` で欠損月を確認します。
- **地域別電力係数**：`ghg_factor_import` で公式の地域係数を登録し、`ghg_calculate` で `factor_id` を指定します。

## FAQ

**MWh は自動的に kWh に変換されますか？**
いいえ。`E_GHG_UNIT_MISMATCH` で明示的に停止します。事前に kWh へ換算して取り込んでください。

**スキャンされた電気料金 PDF を読み込めますか？**
いいえ。`ghg_ingest_pdf` はテキスト層のみを抽出し OCR を含みません。`date,kwh` 形式の CSV に変換してご利用ください。

**出力した ESRS E1 パックをそのまま法定開示や第三者保証に使えますか？**
いいえ。公開参照係数を用いた `alpha` 段階の事前調書ツールであり、正式な第三者保証の代替にはなりません。

## エコシステムと相互運用

`dsh-ghg` は PerryLink DSH プラグイン群の一部であり、`dsh-excel-reconcile`、`dsh-deliverables`、`dsh-audit-log` と連携できます。一覧は [docs/family.md](docs/family.md) をご覧ください。

## 開発とライセンス

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスで公開されています。本プラグインはコミュニティ製であり、DeepSeek 公式とは無関係です。
