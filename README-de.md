# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline-Plugin für die Scope-2-Strom-THG-Bilanzierung in DeepSeek Harness (DSH). Liest Strom-CSVs und PDFs mit Textschicht ein, berechnet standortbasierte tCO2e-Emissionen, prüft jede Zeile, kontrolliert die 12-Monats-Abdeckung und exportiert lokal 3-Blatt-Arbeitspapiere sowie 4-Blatt-Teil-ESRS-E1-Mappen.

![dsh-ghg Tool-Karte](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Überblick

`dsh-ghg` registriert 13 Offline-Tools (`ghg_*`) für Standortgrenzen-Import, CSV- (bis 50.000 Zeilen) und Text-PDF-Import (`pdfjs-dist`, ohne OCR), standortbasierte Berechnung (`kWh × factor_value_kg_per_kwh ÷ 1000`) mit dem öffentlichen Referenzfaktor `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) oder eigenen versionierten Faktoren, zeilenweise Nachberechnung, 3-Blatt-`.xlsx`-Arbeitspapiere, 4-Blatt-Teil-ESRS-E1-Mappen, Monatsabdeckung und GHG-Protocol-Scope-3-Auswertungen (15 Kategorien). Derzeit im `alpha`-Stadium mit öffentlichen synthetischen Beispieldaten.

## Schnellstart

1. Plugin im DSH-Profil installieren:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Bauen und das mitgelieferte synthetische Beispiel prüfen (erwartet `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. `ghg_facility_import`, `ghg_ingest` (oder `ghg_ingest_pdf`), `ghg_calculate` und `ghg_verify_row` aufrufen und anschließend Arbeitspapier oder Teil-ESRS-E1-Paket exportieren (Beispiel: `samples/quickstart/input/electricity-2026.csv`).

![dsh-ghg Schnellstart-Ausgabe](docs/assets/quickstart.png)

## Kernfunktionen

- **Strikte Stromdaten-Erfassung**: `ghg_ingest` prüft `date`/`month` + `kwh`-Spalten und das 50.000-Zeilen-Limit, lehnt `MWh` sowie leere oder nicht-endliche Werte ab und speichert `evidence_sha256`; `ghg_ingest_pdf` extrahiert Textschichten mit `pdfjs-dist`.
- **Standard- & versionierte Emissionsfaktoren**: Enthält `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) und unterstützt eigene Faktoren über `ghg_factor_import` und `ghg_match_factor`.
- **Zeilenweise Prüfung**: `ghg_verify_row` berechnet jede Zeile anhand ihres Faktors neu, setzt fehlerfreie Zeilen auf `verified` und meldet Abweichungen mit `E_GHG_RECALC_MISMATCH`.
- **Arbeitspapier- & Teil-ESRS-E1-Export**: `ghg_export_workpaper` erstellt ein 3-Blatt-`.xlsx`, `ghg_export_esrs_pack` eine 4-Blatt-Teil-ESRS-E1-Mappe, `ghg_export_esrs` eine CSV-Zusammenfassung.
- **Abdeckung & Scope-3-Aggregation**: `ghg_period_coverage` meldet fehlende Monate im Berichtsjahr; `ghg_scope3_summary` aggregiert 15 Scope-3-Kategorien inkl. `issues`.

## Funktionsweise

![dsh-ghg Ablaufdiagramm](docs/assets/dsh-ghg-flow-v5-light.svg)

Daten werden lokal in der Speicherdomäne `ghg` (v1) in 5 Tabellen (`facilities`, `activities`, `lines`, `factors`, `scopes`) gespeichert. Nach Berechnung und Prüfung erfolgen Exporte unter `safeExportPath`-Schutz nach `<Datenwurzel>/exports/`. Keine Netzwerk- oder Modellaufrufe; Originaldateien bleiben unverändert.

## Befehle, Tools & Oberfläche

Das Plugin registriert 13 `ghg_*`-Tools (R0 nur lesend, R1 lokal schreibend) ohne eigene Web-UI oder Slash-Befehle:

| Tool | Risikostufe | Zweck |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Standort-Metadaten (`id`/`name`/`site`/`region`) importieren |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Strom-CSV oder Text-PDF (ohne OCR) importieren |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Aktiven Netzfaktor abfragen oder versionierte Faktoren importieren |
| `ghg_scope_import` | R1 | Öffentliche/synthetische Scope-1/3-Werte für Teil-ESRS-Pakete importieren |
| `ghg_calculate` / `ghg_verify_row` | R1 | tCO2e-Zeilen berechnen und zeilenweise prüfen (`verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 3-Blatt-Arbeitspapier, ESRS-E1-CSV und 4-Blatt-Teil-ESRS-E1-Paket exportieren |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 12-Monats-Abdeckung prüfen und 15 Scope-3-Kategorien aggregieren |

Alle Details und Fehlercodes stehen in [docs/configuration.md](docs/configuration.md).

## Konfiguration

Keine Schemastery-`Config`-Schlüssel; das lokale Datenverzeichnis wird per Umgebungsvariable gesetzt:

| Umgebungsvariable | Standard | Beschreibung |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Lokales Daten- und `exports/`-Stammverzeichnis (sonst `cwd`) |

Siehe [docs/configuration.md](docs/configuration.md) für Details.

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Rein offline**: Keine Netzwerkanfragen, Modellaufrufe oder Telemetrie; Eingabedateien sind schreibgeschützt, Exporte durch `safeExportPath` abgesichert.
- **Strikte Prüfung**: Lehnt `MWh`, leere/nicht-endliche Werte (`E_GHG_UNIT_MISMATCH`) und >50.000 Zeilen (`E_GHG_BILL_INCOMPLETE`) ab; `ghg_ingest_pdf` führt kein OCR auf gescannten PDFs aus.
- **Alpha- & Nicht-Prüfungs-Umfang**: Nur mit öffentlichen synthetischen Daten validiert; ESRS E1 deckt nur Scope 2 ab (nicht importierte Scope 1/3 als `not in boundary`) und ersetzt keine akkreditierte Prüfung.

## Kompatibilität

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (angepasst an `0.4.1-alpha.1` PTC-Standardmodus) · License: Apache-2.0

Laufzeitabhängigkeiten: `fflate`, `pdfjs-dist`, `zod`. Erfordert die Host-Dienste `tools` und `storageDomain`.

## Erweiterungen & Fortgeschrittene Nutzung

- **Mehrstandort-Jahresbilanz**: Jedem Werk eine eindeutige `facility_id` (`[A-Za-z0-9._-]`) zuweisen und mit `ghg_period_coverage` fehlende Monate erkennen.
- **Regionale Netzfaktoren**: Offizielle Faktoren über `ghg_factor_import` importieren und `factor_id` an `ghg_calculate` übergeben.

## FAQ

**Wandelt `ghg_ingest` MWh automatisch in kWh um?**
Nein. Es meldet `E_GHG_UNIT_MISMATCH`, statt Einheiten zu raten; bitte vorab in kWh umrechnen.

**Können gescannte Stromrechnungen als PDF eingelesen werden?**
Nein. `ghg_ingest_pdf` extrahiert nur eingebettete Textschichten ohne OCR; gescannte Belege bitte als `date,kwh`-CSV aufbereiten.

**Ist das exportierte ESRS-E1-Paket direkt für offizielle Offenlegungen oder Testate geeignet?**
Nein. Es handelt sich um ein `alpha`-Vorinventar-Werkzeug für Scope 2 mit öffentlichen Referenzfaktoren und ersetzt kein akkreditiertes Testat.

## Ökosystem & Interoperabilität

`dsh-ghg` gehört zur PerryLink-DSH-Suite und arbeitet mit `dsh-excel-reconcile`, `dsh-deliverables` und `dsh-audit-log` zusammen. Gesamtkatalog unter [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run check
```

Veröffentlicht unter der [Apache-2.0](LICENSE)-Lizenz. Community-Plugin, nicht mit DeepSeek verbunden.
