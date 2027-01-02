# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness(DSH)용 오프라인 Scope 2 전력 온실가스(GHG) 산정 플러그인입니다. 전력 CSV 및 텍스트 레이어 PDF 수집, 공개/사용자 지정 전력 배출계수 환산, 행 단위 재계산 검증, 12개월 커버리지 점검, 3시트 감사 조서 및 4시트 부분 ESRS E1 통합 문서 내보내기를 로컬에서 수행합니다.

![dsh-ghg 도구 카드](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## 개요

`dsh-ghg`는 13개의 오프라인 도구(`ghg_*`)를 등록하여 사업장 경계 가져오기, CSV(최대 50,000행) 및 텍스트 레이어 PDF(`pdfjs-dist`, OCR 없음) 수집, 기본 공개 참조 계수 `electricity-location-cn-2022-v1`(`0.5703 kgCO2e/kWh`) 또는 버전 관리된 사용자 지정 계수를 사용한 위치 기반 산정(`kWh × factor_value_kg_per_kwh ÷ 1000`), 행별 재계산 검증, 3시트 `.xlsx` 조서 및 4시트 부분 ESRS E1 내보내기, 연간 월별 커버리지 점검, GHG Protocol Scope 3 15개 카테고리 집계를 지원합니다. 현재 공개 합성 샘플 기반 `alpha` 단계입니다.

## 빠른 시작

1. DSH 프로필에 플러그인을 설치합니다:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. 빌드 후 기본 합성 샘플 검증을 실행합니다(`quickstart ok` 출력):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. `ghg_facility_import`, `ghg_ingest`(또는 `ghg_ingest_pdf`), `ghg_calculate`, `ghg_verify_row`를 순서대로 호출한 뒤 조서 또는 ESRS E1 팩을 내보냅니다(기본 샘플: `samples/quickstart/input/electricity-2026.csv`).

![dsh-ghg 빠른 시작 출력](docs/assets/quickstart.png)

## 핵심 기능

- **엄격한 전력 데이터 수집(CSV / 텍스트 레이어 PDF)**: `ghg_ingest`는 `date`/`month` + `kwh` 헤더와 50,000행 제한을 검증하고 `MWh`·공백·비유한 값을 거부하며 `evidence_sha256`을 기록합니다. `ghg_ingest_pdf`는 `pdfjs-dist`로 텍스트 레이어를 추출합니다.
- **기본 및 버전 관리 배출계수**: 공개 참조 계수 `electricity-location-cn-2022-v1`(`0.5703 kgCO2e/kWh`)을 내장하며 `ghg_factor_import`와 `ghg_match_factor`로 사용자 지정 계수를 지원합니다.
- **행 단위 재계산 검증**: `ghg_verify_row`가 각 행의 계수로 재계산해 오차가 없는 행을 `verified`로 전환하고, 불일치 시 `mismatches`, `recalc_diff`, `E_GHG_RECALC_MISMATCH`를 반환합니다.
- **조서 및 부분 ESRS E1 내보내기**: `ghg_export_workpaper`(3시트 `.xlsx`), `ghg_export_esrs_pack`(4시트 부분 ESRS E1 `.xlsx`), `ghg_export_esrs`(CSV 요약)을 생성합니다.
- **커버리지 및 Scope 3 집계**: `ghg_period_coverage`로 12개월 누락 월을 확인하고 `ghg_scope3_summary`로 15개 카테고리를 집계하며 이상 항목을 `issues`로 보고합니다.

## 작동 방식

![dsh-ghg 워크플로 다이어그램](docs/assets/dsh-ghg-flow-v5-light.svg)

로컬 `ghg`(v1) 스토리지 도메인에 5개 테이블(`facilities`, `activities`, `lines`, `factors`, `scopes`)을 유지합니다. 수집·산정·행 검증을 거쳐 `safeExportPath` 삼중 경로 검사를 통과한 뒤 `<데이터 루트>/exports/`에 내보냅니다. 네트워크·모델 호출은 없으며 원본 파일은 변경되지 않습니다.

## 명령, 도구 및 UI

13개의 `ghg_*` 도구(R0 읽기 전용, R1 로컬 쓰기)를 등록하며 별도의 Web UI나 슬래시 명령은 없습니다:

| 도구 | 위험 수준 | 용도 |
| --- | --- | --- |
| `ghg_facility_import` | R1 | 사업장 경계 메타데이터(`id`/`name`/`site`/`region`) 가져오기 |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | 전력 CSV 또는 텍스트 레이어 PDF(OCR 없음) 수집 |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | 유효 전력 계수 조회 또는 버전 지정 계수 가져오기 |
| `ghg_scope_import` | R1 | 부분 ESRS 팩용 공개/합성 Scope 1/3 수치 가져오기 |
| `ghg_calculate` / `ghg_verify_row` | R1 | tCO2e 명세 계산 및 행 단위 재계산 검증(`verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 3시트 조서, ESRS E1 CSV, 4시트 부분 ESRS E1 팩 내보내기 |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 12개월 커버리지 점검 및 Scope 3 15개 카테고리 집계 |

자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 설정

Schemastery `Config` 키는 없으며 환경 변수로 로컬 저장 경로를 제어합니다:

| 환경 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | 로컬 데이터 및 `exports/` 루트(미설정 시 `cwd`) |

상세 파라미터는 [docs/configuration.md](docs/configuration.md)를 확인하세요.

## 보안 경계, 권한 및 알려진 제한 사항

- **완전 오프라인 실행**: 네트워크 요청, 모델 호출, 텔레메트리가 전혀 없으며 원본 파일은 읽기 전용이고 내보내기 경로는 `safeExportPath`로 보호됩니다.
- **엄격한 검증(암묵적 변환 없음)**: `MWh`, 빈 값, 비유한 숫자는 `E_GHG_UNIT_MISMATCH`, 누락 열 또는 50,000행 초과는 `E_GHG_BILL_INCOMPLETE`를 반환합니다. 스캔된 이미지 PDF의 OCR은 지원하지 않습니다.
- **Alpha 및 비보증 범위**: 공개 합성 샘플 기준의 `alpha` 도구이며 ESRS E1은 Scope 2만 다룹니다(미입력 Scope 1/3은 `not in boundary` 표시). 제3자 검증이나 공식 공시를 대체하지 않습니다.

## 호환성

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`(`0.4.1-alpha.1` PTC 기본 모드 호환) · License: Apache-2.0

런타임 의존성은 `fflate`, `pdfjs-dist`, `zod`이며 호스트 프로필에 `tools` 및 `storageDomain` 서비스가 필요합니다.

## 확장 및 고급 활용

- **다사업장 연간 인벤토리**: 사업장마다 고유 `facility_id`(`[A-Za-z0-9._-]`)를 부여하고 `ghg_period_coverage`로 누락 월을 점검합니다.
- **지역별 전력 계수**: `ghg_factor_import`로 공식 지역 계수를 등록하고 `ghg_calculate`에서 `factor_id`를 지정합니다.

## FAQ

**MWh 단위가 자동으로 kWh로 변환되나요?**
아니요. `E_GHG_UNIT_MISMATCH` 오류를 반환하므로 먼저 kWh 단위로 변환한 뒤 수집해야 합니다.

**스캔한 전기요금 고지서 PDF도 가져올 수 있나요?**
아니요. `ghg_ingest_pdf`는 텍스트 레이어만 추출하며 OCR을 포함하지 않습니다. `date,kwh` CSV로 정리해 사용하세요.

**내보낸 ESRS E1 통합 문서를 공식 공시나 제3자 검증용 확정본으로 사용할 수 있나요?**
아니요. 공개 참조 계수를 사용하는 `alpha` 사전 조서 도구이며 공인 제3자 검증을 대체하지 않습니다.

## 생태계 및 상호운용성

`dsh-ghg`는 PerryLink DSH 플러그인 제품군에 속하며 `dsh-excel-reconcile`, `dsh-deliverables`, `dsh-audit-log`와 함께 활용할 수 있습니다. 전체 목록은 [docs/family.md](docs/family.md)를 참조하세요.

## 개발 및 라이선스

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다. 커뮤니티 플러그인이며 DeepSeek 공식과 무관합니다.
