# dsh-ghg

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

面向 DeepSeek Harness（DSH）的离线范围二（Scope 2）碳排放核算插件，支持电费 CSV 与文本型 PDF 入库、公开/自定义电网因子折算、逐行复算核验、年度月度覆盖度统计，以及 3 页底稿与 4 页部分 ESRS E1 工作簿导出。

![dsh-ghg 工具卡片](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## 简介

`dsh-ghg` 提供 13 个纯本地碳核算工具（`ghg_*`），按「设施边界导入 → 电费活动入库 → 地点因子折算 → 逐行复算 → 底稿与 ESRS E1 导出」链路运行。支持 CSV（单批上限 50,000 行）与文本型 PDF（`pdfjs-dist`，不做 OCR）入库，采用内置公开参考电网因子 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`）或自定义导入因子，按 `kWh × factor_value_kg_per_kwh ÷ 1000` 折算为 tCO2e，并输出 3 页审计底稿、4 页部分 ESRS E1 工作簿、12 个月覆盖度报告与 Scope 3 十五类汇总。当前处于公开合成样例 `alpha` 阶段。

## 快速上手

1. 在 DSH profile 中安装插件：

```bash
dsh plugin --profile <name> add dsh-ghg
```

### 装完后第一句试试

> 我有一份全年电费台账，帮我折算成范围二排放，逐行复算后导出底稿和 ESRS E1 摘要。

*(自带样例路径：`samples/quickstart/input/electricity-2026.csv`，零准备直接可测)*


2. 在源码检出目录构建并运行自带合成样例自检（预期输出 `quickstart ok`）：

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. 在会话中依次调用 `ghg_facility_import`、`ghg_ingest`（或 `ghg_ingest_pdf`）、`ghg_calculate`、`ghg_verify_row`，再导出底稿或 ESRS E1 工作簿。

![dsh-ghg 快速上手输出](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **严格电费活动入库（CSV / 文本型 PDF）**：`ghg_ingest` 校验 `date`/`month` + `kwh` 表头、列宽与 50,000 行上限，拒绝 `MWh`、空值与非有限数，保留原文 `evidence_sha256` 并按业务键幂等去重；`ghg_ingest_pdf` 使用 `pdfjs-dist` 提取文本层日期与 kWh。
- **地点因子与自定义版本化因子**：内置公开参考因子 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`），支持 `ghg_factor_import` 导入自定义因子与 `ghg_match_factor` 只读查询。
- **逐行复算与状态推进**：`ghg_verify_row` 用每行绑定的因子重新验算排放量，零差异标记为 `verified`，不一致返回 `mismatches`、`recalc_diff` 与 `E_GHG_RECALC_MISMATCH`。
- **底稿与部分 ESRS E1 导出**：`ghg_export_workpaper` 导出 3 页 `.xlsx`（Facilities / Activities / Emissions）；`ghg_export_esrs_pack` 导出 4 页部分 ESRS E1 `.xlsx`（摘要 / 方法 / 数据质量 / 明细）；`ghg_export_esrs` 导出 CSV 摘要。
- **年度覆盖度与 Scope 3 汇总**：`ghg_period_coverage` 检查报告年 12 个月覆盖与缺失月份；`ghg_scope3_summary` 按 GHG Protocol 十五类汇总并显式报告越界类别与负值 `issues`。

## 工作原理

![dsh-ghg 工作流程图](docs/assets/dsh-ghg-flow-v5-light.svg)

插件在本地存储域 `ghg`（v1）维护 5 张表（`facilities`、`activities`、`lines`、`factors`、`scopes`）。入库后按设施与报告期计算 tCO2e 明细，经 `ghg_verify_row` 逐行复算闭环，最后在 `safeExportPath` 三重路径校验下将底稿与 ESRS E1 产物写入 `<数据根目录>/exports/`。全流程零网络、零模型调用，原始文件只读不改。

## 命令、工具与界面

插件注册 13 个 `ghg_*` 工具（R0 只读，R1 本地写入），无独立 Web UI 或斜杠命令：

| 工具名 | 风险级别 | 作用 |
| --- | --- | --- |
| `ghg_facility_import` | R1 | 导入设施边界元数据（`id`/`name`/`site`/`region`） |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | 导入电费 CSV 或文本型 PDF（无 OCR） |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | 查询生效电网因子或导入带版本自定义因子 |
| `ghg_scope_import` | R1 | 为部分 ESRS 包导入公开/合成 Scope 1/3 数值 |
| `ghg_calculate` / `ghg_verify_row` | R1 | 计算 tCO2e 明细并逐行复算核验（标记 `verified`） |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 导出 3 页底稿、ESRS E1 CSV 与 4 页部分 ESRS E1 包 |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 统计年度 12 个月覆盖度与 Scope 3 十五类汇总 |

完整 13 工具明细、5 张存储表与错误码见 [docs/configuration.md](docs/configuration.md)。

## 配置

本插件无 Schemastery `Config` 配置项，通过环境变量控制本地存储目录：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | 本地数据与 `exports/` 根目录（均未设时回退 cwd） |

详细参数、存储表结构与错误码清单见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯本地离线执行**：零网络请求、零模型调用、零遥测；原始 CSV / JSON / PDF 只读不改，导出路径经 `safeExportPath`（合法文件名、前缀校验与 `realpath` 重锚）防穿越。
- **严格校验不静默换算**：`MWh`、空值或非有限数直接报 `E_GHG_UNIT_MISMATCH`，缺列或超 50,000 行报 `E_GHG_BILL_INCOMPLETE`；`ghg_ingest_pdf` 仅抽文字层，不处理扫描件或图片型 PDF。
- **非鉴证级、仅部分覆盖**：当前处于 `alpha` / `partial` 阶段，默认因子为公开参考值，ESRS E1 仅覆盖 Scope 2（Scope 1/3 未导入时标注 `not in boundary`），不替代第三方鉴证或正式对外披露定稿。

## 兼容性

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**5,610**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-ghg)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

运行期依赖为 `fflate`、`pdfjs-dist` 与 `zod`；宿主 profile 需提供 `tools` 与 `storageDomain` 服务。

## 扩展与进阶

- **多厂区年度盘查**：为每个厂区建立唯一 `facility_id`（仅限 `[A-Za-z0-9._-]`），分月导入后用 `ghg_period_coverage` 检查 12 个月缺月情况。
- **自定义区域因子**：通过 `ghg_factor_import` 导入目标地区官方电网因子，并在 `ghg_calculate` 中显式指定 `factor_id`。

## FAQ

**电费表里单位写成 MWh 会自动换算成 kWh 吗？**
不会。插件采用严格校验策略，遇到 `MWh` 或空值会直接报 `E_GHG_UNIT_MISMATCH`，请先统一换算为纯 kWh 数值后再导入。

**扫描件或拍照生成的电费 PDF 能否直接导入？**
不能。`ghg_ingest_pdf` 仅提取文本型 PDF 的文字层、不包含 OCR 引擎；扫描件请先整理为 `date,kwh` CSV 后走 `ghg_ingest`。

**导出的 ESRS E1 工作簿能直接作为对外披露或鉴证定稿吗？**
不能。本包为公开合成样例验证的 `alpha` 阶段工具，仅提供 Scope 2 盘查底稿与部分 ESRS E1 摘要，不替代正式鉴证机构审核。

## 生态与互操作

`dsh-ghg` 是 PerryLink DSH 可持续发展与核查插件矩阵中的碳排放核算组件，可与 `dsh-excel-reconcile`、`dsh-deliverables`、`dsh-audit-log` 等插件配合使用。完整插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证发布。本插件为社区作品，与 DeepSeek 官方无关。

<!-- automd:footer -->
<!-- /automd:footer -->
