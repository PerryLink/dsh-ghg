# dsh-ghg

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Español | [Português](README-pt.md) | [हिन्दी](README-hi.md)

Complemento sin conexión de contabilidad de emisiones GEI de electricidad de Alcance 2 para DeepSeek Harness (DSH). Ingiere CSV de electricidad y PDF con capa de texto, calcula emisiones tCO2e basadas en ubicación, verifica cada fila, comprueba la cobertura de 12 meses y exporta papeles de trabajo de 3 hojas y paquetes parciales ESRS E1 de 4 hojas localmente.

![dsh-ghg tool card](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Descripción general

`dsh-ghg` registra 13 herramientas sin conexión (`ghg_*`) que cubren importación de límites de instalaciones, ingesta de CSV (hasta 50,000 filas) y PDF con capa de texto (`pdfjs-dist`, sin OCR), cálculo de emisiones basadas en ubicación (`kWh × factor_value_kg_per_kwh ÷ 1000`) usando el factor de referencia público integrado `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) o factores versionados personalizados, verificación de recálculo fila por fila, papeles de trabajo `.xlsx` de 3 hojas, libros parciales ESRS E1 de 4 hojas, comprobaciones de cobertura mensual anual y resúmenes de Alcance 3 en 15 categorías del GHG Protocol. Actualmente en `alpha` con conjuntos sintéticos públicos.

## Inicio rápido

1. Instala el complemento en tu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Compila y ejecuta la comprobación sintética de inicio rápido incluida (espera `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Llama a `ghg_facility_import`, `ghg_ingest` (o `ghg_ingest_pdf`), `ghg_calculate` y `ghg_verify_row`, y luego exporta tu papel de trabajo o paquete parcial ESRS E1.

![dsh-ghg quickstart output](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta estricta de actividad eléctrica**: `ghg_ingest` valida encabezados `date`/`month` + `kwh`, anchos de columna y el límite de 50,000 filas, rechazando `MWh` y valores vacíos o no finitos mientras calcula el hash de originales (`evidence_sha256`); `ghg_ingest_pdf` extrae filas de capa de texto vía `pdfjs-dist`.
- **Factores de emisión predeterminados y versionados**: Incluye el factor público de referencia `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) y admite factores personalizados mediante `ghg_factor_import` y `ghg_match_factor`.
- **Verificación a nivel de fila**: `ghg_verify_row` recalcula cada línea contra su factor almacenado, promoviendo filas sin diferencia a `verified` y marcando discrepancias con `E_GHG_RECALC_MISMATCH`.
- **Exportaciones de papel de trabajo y ESRS E1 parcial**: `ghg_export_workpaper` genera un `.xlsx` de 3 hojas (Facilities / Activities / Emissions); `ghg_export_esrs_pack` genera un libro parcial ESRS E1 de 4 hojas; `ghg_export_esrs` genera un resumen CSV.
- **Cobertura y consolidación de Alcance 3**: `ghg_period_coverage` informa la cobertura de 12 meses y meses faltantes; `ghg_scope3_summary` agrega las 15 categorías del GHG Protocol señalando `issues` fuera de rango o negativos.

## Cómo funciona

![dsh-ghg workflow diagram](docs/assets/dsh-ghg-flow-v5-light.svg)

El estado se persiste en el dominio de almacenamiento local `ghg` (v1) en 5 tablas (`facilities`, `activities`, `lines`, `factors`, `scopes`). Las actividades ingeridas se convierten a tCO2e, se verifican fila por fila y se exportan a `<data root>/exports/` bajo triple control `safeExportPath`. No ocurren llamadas de red ni a modelos, y los archivos originales permanecen intactos.

## Comandos, herramientas e interfaz

Este complemento registra 13 herramientas `ghg_*` (R0 solo lectura, R1 escritura local) y no añade interfaz Web personalizada ni comandos barra:

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Importa metadatos de límites de instalación (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingiere CSV de electricidad o PDF con capa de texto (sin OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Consulta el factor de red activo o importa factores personalizados versionados |
| `ghg_scope_import` | R1 | Importa cifras públicas/sintéticas de Alcance 1/3 para paquetes ESRS parciales |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calcula líneas tCO2e y verifica cada fila (estado `verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Exporta papel de trabajo de 3 hojas, CSV ESRS E1 y paquete parcial ESRS E1 de 4 hojas |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Comprueba cobertura de 12 meses y agrega datos de Alcance 3 en 15 categorías |

Consulta [docs/configuration.md](docs/configuration.md) para ver los detalles completos de herramientas, tablas de almacenamiento y códigos de error.

## Configuración

No se definen claves Schemastery `Config`; configura la raíz de almacenamiento local mediante variable de entorno:

| Variable de entorno | Predeterminado | Descripción |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Raíz local de datos y `exports/` (usa `cwd` si ambas están sin definir) |

Consulta [docs/configuration.md](docs/configuration.md) para parámetros, tablas y códigos de error.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo sin conexión**: Cero solicitudes de red, cero llamadas a modelos, cero telemetría; los archivos CSV/JSON/PDF de entrada son de solo lectura y las exportaciones están protegidas por `safeExportPath` (`E_GHG_PATH_INVALID` / `E_GHG_PATH_NOT_ALLOWED`).
- **Análisis estricto**: Rechaza `MWh`, vacíos, números no finitos (`E_GHG_UNIT_MISMATCH`), columnas mal formadas o >50,000 filas (`E_GHG_BILL_INCOMPLETE`); `ghg_ingest_pdf` no realiza OCR en PDF escaneados.
- **Alcance alpha y sin aseguramiento**: Validado únicamente en datos públicos/sintéticos; ESRS E1 cubre Alcance 2 (Alcance 1/3 no importados marcados `not in boundary`) y no sustituye verificación de terceros ni reportes regulatorios formales.

## Compatibilidad

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **5,610** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-ghg); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

Dependencias de ejecución: `fflate`, `pdfjs-dist`, `zod`. Requiere servicios de host `tools` y `storageDomain`.

## Extensiones y uso avanzado

- **Inventario anual multisede**: Asigna valores únicos `facility_id` (`[A-Za-z0-9._-]`) por planta y ejecuta `ghg_period_coverage` para detectar meses faltantes antes de cerrar el año de reporte.
- **Factores de red regionales**: Importa factores oficiales regionales con `ghg_factor_import` y pasa el `factor_id` versionado a `ghg_calculate`.

## Preguntas frecuentes

**¿`ghg_ingest` convierte automáticamente MWh a kWh?**
No. Falla explícitamente con `E_GHG_UNIT_MISMATCH` en lugar de adivinar unidades; convierte primero las cantidades a valores simples en kWh.

**¿Puede leer facturas eléctricas escaneadas en formato PDF?**
No. `ghg_ingest_pdf` extrae solo capas de texto incrustadas y no incluye OCR; exporta o transcribe primero las facturas escaneadas a un CSV `date,kwh`.

**¿El paquete ESRS E1 exportado está listo para aseguramiento formal o presentación regulatoria?**
No. Es una herramienta `alpha` de papeles de trabajo preinventario que cubre Alcance 2 con factores públicos de referencia y no sustituye aseguramiento acreditado.

## Ecosistema e interoperabilidad

`dsh-ghg` es el complemento de contabilidad de carbono de Alcance 2 en la suite DSH de PerryLink, combinándose con `dsh-excel-reconcile`, `dsh-deliverables` y `dsh-audit-log`. Explora el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo la licencia [Apache-2.0](LICENSE). Complemento comunitario, no afiliado a DeepSeek.

<!-- automd:footer -->
