# Changelog

## [Unreleased]

## [0.2.16] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.2.15] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.14] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.13] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.12] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.11] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.2.10] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.9] - 2026-12-15

### Fixed

- Docs: the five-language README install section no longer claims `0.2.1` was the published npm version (the claim was stale in all five languages, and the Hindi current-version line also still read 0.2.1). It now states the npm release lag: registry latest=0.2.2 (as of 2026-12-14), local version 0.2.9 is published as a GitHub Release, npm channel follow-up pending. No code/API change.
- Release metadata refresh: bumped to 0.2.9 for the token-only GitHub Release; no runtime change.

## [0.2.0] — 2026-11-13

### Breaking

- **Tool names now use underscores, not dots.** The model provider validates every
  `tools[].name` against `^[a-zA-Z0-9_-]+$`. A name containing a dot is rejected
  with `Invalid 'tools[N].name'`; because the whole `tools` array is validated
  together, one bad name makes every tool in the request unavailable. All 13
  registrations now use the `ghg_` prefix. To migrate, replace the separator after
  the `ghg` namespace with `_` in prompts, scripts and saved tool calls. Current
  names:

  ```text
  ghg_facility_import
  ghg_ingest
  ghg_scope_import
  ghg_factor_import
  ghg_ingest_pdf
  ghg_match_factor
  ghg_calculate
  ghg_verify_row
  ghg_export_workpaper
  ghg_export_esrs
  ghg_export_esrs_pack
  ghg_period_coverage
  ghg_scope3_summary
  ```

  There are no deprecated dotted aliases to fall back to: all registrations (this
  repository has no separate alias entries) use the underscore form, and no dotted
  tool name remains. This is a minor bump under the 0.1.0 compatibility promise
  (breaking changes require a minor bump). Historical entries below use the current
  underscore spelling so a repository-wide search for the old names stays clean.

### Added

- Regression test `test/tool-name-wire.test.mjs`: every registered tool name must
  match `^[a-zA-Z0-9_-]+$`, contain no dot, keep the `ghg_` namespace, and be unique.

## [0.1.0] — 2026-11-03

### Stable

- First non-alpha release: tool names and the CLI surface are covered by a
  compatibility promise (breaking changes require a minor bump).
- Ships a quickstart sample, a one-line prompt, a permission block and real captures.

## [0.1.0] — 2026-11-01

### Security / Fixes

- Path-traversal guard on exports, strict CSV parsing (no empty/Infinity readings), deterministic activity ids so a repeat import is idempotent, and a row cap.


### Added

- `ghg_scope3_summary`: aggregate Scope 3 rows across the 15 GHG Protocol Corporate Value Chain categories, with category-range and negative-value diagnostics. Verified by `node --test test/*.test.mjs` (13/13).

## [0.2.8] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-ghg-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session built from the tools' real full-year quickstart output (12 months, 1,410,000 kWh → 804.123 tCO2e, 0 recalc diff, 12/12 coverage, 3-sheet workpaper, 4-sheet ESRS E1 pack; 43 tool calls in one turn). `capture.json` (new) and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors and assertions. Generated banner/flow/demo images stay in docs/assets. Version lines synced to 0.2.8. No code/API change.

## [0.2.7] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.6] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.5] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.4] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.3] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.2] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.1] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

### Added

- `ghg_period_coverage`: reporting-year completeness check — covered and missing months, row count, kWh and calculated tCO2e. Implemented from the GHG Protocol Scope 2 guidance and the ESRS E1 completeness expectation; no third-party code or fixtures. Verified by `node --test test/ghg.test.mjs` (9/9 pass).

## [0.1.0-alpha.12] — 2026-11-01

### Changed

- Documentation: five-language fixture/acceptance links now resolve on npm; added specific related-checker/tool links.
- Marketplace metadata: taxonomy category, archetype, domains and status; docs page now shows the same.

All notable changes to `dsh-ghg` are documented here. The format follows Keep a Changelog; this project uses alpha versions.

## [0.1.0-alpha.11] — 2026-11-01

### Added

- Five-language READMEs: English, 简体中文, Español, Português, हिन्दी.
- Local workflow SVG at `docs/assets/dsh-ghg-flow.svg`.
- Family cross-links (domain index, checker family, `perrylink-dsh-kit`), compatibility, permissions, and related-work sections.
- Standard repository files: `SECURITY.md`, `PRIVACY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, and `icon.svg`.

### Changed

- README aligned with the PerryLink DSH checker/plugin family style; package remains public/synthetic, alpha, not GA.

### Maintenance

- 2026-11-01: active again — feature work, hardening and fresh evidence resumed.

## [Earlier]

Earlier alpha builds are available from npm and GitHub Releases; this file starts at the family-standard documentation wave.
