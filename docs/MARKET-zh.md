# 用电碳排放（范围二）

把全年电费台账折算成范围二（Scope 2）的 tCO2e——纯本地离线运行，支持 CSV 与文本型 PDF 入库、电网排放因子折算、逐行复算核验，以及 3 页审计底稿与 4 页部分 ESRS E1 工作簿导出。

![dsh-ghg 快速上手输出](assets/quickstart.png)

## 适用场景

- 企业 ESG、环安或财务团队整理多厂区全年购电台账，快速核算 Scope 2 地点法排放量。
- 需要在导出底稿前逐行复算校验排放量并检查 12 个月覆盖度、缺月情况。
- 需要生成可复核的 3 页 Excel 审计底稿（Facilities / Activities / Emissions）与 4 页部分 ESRS E1 摘要包。

## 核心能力

- **严格电费活动入库（CSV / 文本型 PDF）**：`ghg_ingest` 校验 `date`/`month` 与 `kwh` 列及 50,000 行上限，拒绝 `MWh`、空值与非有限数并记录 `evidence_sha256`；`ghg_ingest_pdf` 通过 `pdfjs-dist` 提取文本层日期与用电量（不做 OCR）。
- **内置与自定义电网因子**：自带公开参考因子 `electricity-location-cn-2022-v1`（`0.5703 kgCO2e/kWh`），支持 `ghg_factor_import` 导入带版本的区域电网因子与 `ghg_match_factor` 查询。
- **逐行复算核验**：`ghg_verify_row` 用每行绑定因子重新计算 tCO2e，零差异推进为 `verified`，不一致时明确报出 `mismatches`、`recalc_diff` 与 `E_GHG_RECALC_MISMATCH`。
- **底稿与 ESRS E1 导出**：`ghg_export_workpaper` 输出 3 页 `.xlsx` 底稿，`ghg_export_esrs_pack` 输出 4 页部分 ESRS E1 工作簿，`ghg_export_esrs` 输出 CSV 摘要；另支持 `ghg_period_coverage` 12 个月覆盖度检查与 `ghg_scope3_summary` 十五类汇总。

![dsh-ghg 工作流程图](assets/dsh-ghg-flow-v5-light.svg)

## 装完后第一句试试

> 我有一份全年电费台账，帮我折算成范围二排放，逐行复算后导出底稿和 ESRS E1 摘要。

（随包自带样例：`samples/quickstart/input/electricity-2026.csv`，零准备即可验证。）

## 安全与边界

- **100% 本地离线**：零网络请求、零模型调用、零遥测；原始电费文件只读不改，导出受 `safeExportPath` 三重路径校验保护。
- **严格校验不静默换算**：遇到 `MWh`、空值或扫描件 PDF 不做猜测换算或 OCR，直接给出结构化错误码。
- **非鉴证级范围声明**：当前处于公开合成样例 `alpha` 阶段，默认因子为公开参考值，ESRS E1 仅覆盖 Scope 2（未导入的 Scope 1/3 标注 `not in boundary`），不替代第三方正式鉴证或法定披露定稿。
