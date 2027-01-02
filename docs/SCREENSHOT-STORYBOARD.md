# dsh-ghg 市场截图分镜（Screenshot Storyboard）

| 序号 | 画面主题 | 对应资产 | 画面重点 |
| --- | --- | --- | --- |
| 1 | 快速上手首图 | `docs/assets/quickstart.png` | 展示全年电费台账 `electricity-2026.csv` 折算 Scope 2 tCO2e、逐行复算 `verified` 与底稿导出结果 |
| 2 | 13 工具能力总览卡片 | `docs/assets/dsh-ghg-tool-card-2026-12-13.png` | 展示 `ghg_*` 13 个工具、R0/R1 权限分级与 5 张本地存储表 |
| 3 | 端到端核算流程图 | `docs/assets/dsh-ghg-flow-v5-light.svg` | 展示「设施导入 → 活动入库 → 因子折算 → 逐行复算 → 底稿 / ESRS E1 导出」全离线链路 |
| 4 | 交互演示动图 | `docs/assets/dsh-ghg-demo.gif` | 展示单次对话触发入库、复算、12 个月覆盖度检查与工作簿导出的完整体验 |

## 脱敏与合规要求

- 截图与样例仅使用随包公开合成数据（`samples/quickstart/input/electricity-2026.csv`），不含真实企业电费单号、户号或隐私信息。
- 明确保留公开参考电网因子（`electricity-location-cn-2022-v1`、`0.5703 kgCO2e/kWh`）与 `alpha` / 非鉴证级声明。
