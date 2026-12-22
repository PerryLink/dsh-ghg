# dsh-ghg 配置、数据模型与错误码参考

## 环境变量与路径

本插件不定义 Schemastery `Config` 配置项，所有路径通过环境变量与工具参数控制：

| 配置项 / 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg`（若均未设则为 cwd） | 本地数据根目录 |
| `DSH_HOME` | 未设置 | 宿主目录，决定默认数据根目录 |
| 导出目录 | `<数据根目录>/exports` | 底稿、ESRS E1 包与 CSV 导出路径，受 `safeExportPath` 三重守卫 |
| `period` | 必填（`YYYY-MM`） | 导入、计算与导出所属报告期 |
| `factor_id` | `electricity-location-cn-2022-v1` | 默认公开电网地点因子（`0.5703 kgCO2e/kWh`），可用 `ghg_factor_import` 覆盖 |
| CSV 行数上限 | `50,000` 行 | 超限在载入前报 `E_GHG_BILL_INCOMPLETE` |
| 设施编号 | `[A-Za-z0-9._-]` | 用于拼接导出文件名，含 `/`、空格或 `..` 报 `E_GHG_PATH_INVALID` |

## 13 个注册工具

| 工具名 | 风险级别 | 说明 |
| --- | --- | --- |
| `ghg_facility_import` | R1（本地写入） | 导入设施边界元数据（`id`/`name`/`site`/`region`） |
| `ghg_ingest` | R1（本地写入） | 导入用电 CSV（`date`/`month` + `kwh`），拒绝 MWh 与单位不一致 |
| `ghg_ingest_pdf` | R1（本地写入） | 从文本型 PDF 提取日期/kWh 行（`pdfjs-dist`，无 OCR） |
| `ghg_match_factor` | R0（只读） | 返回生效的用电地点因子及其公开来源与单位 |
| `ghg_factor_import` | R1（本地写入） | 导入带版本的公开/合成排放因子 |
| `ghg_scope_import` | R1（本地写入） | 为部分 ESRS 包导入公开/合成 Scope 1/3 数值 |
| `ghg_calculate` | R1（本地写入） | 按 `kWh × factor_value_kg_per_kwh ÷ 1000` 生成 tCO2e 明细行 |
| `ghg_verify_row` | R1（本地写入） | 逐行复算明细并返回 `mismatches` / `recalc_diff`，零差异标记 `verified` |
| `ghg_export_workpaper` | R1（本地写入） | 导出 3 页 `.xlsx` 底稿（Facilities / Activities / Emissions） |
| `ghg_export_esrs` | R1（本地写入） | 导出部分 ESRS E1 CSV 摘要（非鉴证级） |
| `ghg_export_esrs_pack` | R1（本地写入） | 导出 4 页部分 ESRS E1 `.xlsx` 工作簿（摘要/方法/数据质量/明细） |
| `ghg_period_coverage` | R0（只读） | 统计报告年 12 个月覆盖与缺失月份、行数、kWh 与 tCO2e |
| `ghg_scope3_summary` | R0（只读） | 按 GHG Protocol 15 类汇总 Scope 3 并报告越界/负值 `issues` |

## 存储数据模型（`ghg` v1，5 张表）

| 表名 | 主键 | 字段 |
| --- | --- | --- |
| `facilities` | `facility_id` | `name`、`site`、`region`、`created_at` |
| `activities` | `activity_id` | `facility_id`、`period`、`date`、`kwh`、`unit`、`evidence_sha256`、`created_at` |
| `lines` | `line_id` | `activity_id`、`facility_id`、`period`、`kwh`、`factor_id`、`factor_value_kg_per_kwh`、`emissions_tco2e`、`state`、`updated_at` |
| `factors` | `factor_id` | `value_kg_per_kwh`、`unit`、`source`、`created_at` |
| `scopes` | `period` | `scope1_tco2e`、`scope3_tco2e`、`source`、`created_at` |

## 错误码清单

统一格式为 `<一句人话>（E_GHG_*）｜下一步：<动作>`：

| 错误码 | 含义 |
| --- | --- |
| `E_GHG_BOUNDARY_MISSING` | 未设置工厂核算边界 |
| `E_GHG_UNIT_MISMATCH` | 电量单位不是 kWh 或数值无法解析 |
| `E_GHG_BILL_INCOMPLETE` | 电费表缺行、缺列、列宽不一致或超出 50,000 行上限 |
| `E_GHG_FACILITY_NOT_FOUND` | 找不到指定设施编号 |
| `E_GHG_FACTOR_UNRESOLVED` | 找不到指定排放因子 |
| `E_GHG_RECALC_MISMATCH` | 逐行复算与已存排放值不一致 |
| `E_GHG_EXPORT_FAILED` | 底稿或 ESRS 包写出失败 |
| `E_GHG_PATH_INVALID` / `E_GHG_PATH_NOT_ALLOWED` | 文件名非法或路径越出 `exports/` 目录 |
