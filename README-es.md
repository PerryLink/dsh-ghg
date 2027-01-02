# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Complemento sin conexión de contabilidad de emisiones GEI de Alcance 2 (electricidad) para DeepSeek Harness (DSH). Ingesta archivos CSV y PDF con capa de texto, calcula emisiones tCO2e basadas en ubicación, verifica cada fila, comprueba la cobertura de 12 meses y exporta papeles de trabajo de 3 hojas y paquetes parciales ESRS E1 de 4 hojas localmente.

![Tarjeta de herramientas dsh-ghg](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Descripción general

`dsh-ghg` registra 13 herramientas sin conexión (`ghg_*`) que cubren la importación de límites de instalaciones, ingesta de CSV (hasta 50.000 filas) y PDF con capa de texto (`pdfjs-dist`, sin OCR), cálculo basado en ubicación (`kWh × factor_value_kg_per_kwh ÷ 1000`) con el factor de referencia público `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) o factores personalizados versionados, verificación de recálculo fila por fila, papeles de trabajo `.xlsx` de 3 hojas, libros parciales ESRS E1 de 4 hojas, cobertura mensual anual y agregaciones Scope 3 de 15 categorías del GHG Protocol. Actualmente en fase `alpha` con datos sintéticos públicos.

## Inicio rápido

1. Instala el complemento en tu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Compila y ejecuta la comprobación rápida incluida (espera `quickstart ok`):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Llama a `ghg_facility_import`, `ghg_ingest` (o `ghg_ingest_pdf`), `ghg_calculate` y `ghg_verify_row`, y luego exporta tu papel de trabajo o paquete parcial ESRS E1 (muestra incluida: `samples/quickstart/input/electricity-2026.csv`).

![Salida rápida de dsh-ghg](docs/assets/quickstart.png)

## Capacidades principales

- **Ingesta estricta de actividad eléctrica**: `ghg_ingest` valida encabezados `date`/`month` + `kwh` y el límite de 50.000 filas, rechazando `MWh` y valores vacíos o no finitos mientras calcula `evidence_sha256`; `ghg_ingest_pdf` extrae capas de texto con `pdfjs-dist`.
- **Factores de emisión predeterminados y versionados**: Incluye el factor público `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) y admite factores personalizados con `ghg_factor_import` y `ghg_match_factor`.
- **Verificación fila por fila**: `ghg_verify_row` recalcula cada línea con su factor asignado, marca las filas sin diferencia como `verified` y reporta discrepancias con `E_GHG_RECALC_MISMATCH`.
- **Exportación de papeles de trabajo y ESRS E1 parcial**: `ghg_export_workpaper` genera un `.xlsx` de 3 hojas; `ghg_export_esrs_pack` genera un libro parcial ESRS E1 de 4 hojas; `ghg_export_esrs` genera un resumen CSV.
- **Cobertura y resumen Scope 3**: `ghg_period_coverage` informa la cobertura de 12 meses y meses faltantes; `ghg_scope3_summary` agrega las 15 categorías del GHG Protocol y destaca `issues`.

## Cómo funciona

![Diagrama de flujo dsh-ghg](docs/assets/dsh-ghg-flow-v5-light.svg)

El estado se guarda en el dominio local `ghg` (v1) en 5 tablas (`facilities`, `activities`, `lines`, `factors`, `scopes`). Tras calcular y verificar fila por fila, las exportaciones se escriben en `<raíz de datos>/exports/` bajo los controles `safeExportPath`. Sin llamadas de red ni de modelo; los archivos originales no se modifican.

## Comandos, herramientas e interfaz

Registra 13 herramientas `ghg_*` (R0 solo lectura, R1 escritura local) sin Web UI ni comandos de barra:

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Importar metadatos de instalaciones (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingestar CSV de electricidad o PDF con texto (sin OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Consultar el factor activo o importar factores personalizados versionados |
| `ghg_scope_import` | R1 | Importar cifras públicas/sintéticas de Scope 1/3 para paquetes ESRS parciales |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calcular líneas tCO2e y verificar cada fila (`verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Exportar papel de trabajo de 3 hojas, CSV ESRS E1 y paquete parcial de 4 hojas |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Comprobar cobertura de 12 meses y agregar Scope 3 de 15 categorías |

Consulta [docs/configuration.md](docs/configuration.md) para detalles completos y códigos de error.

## Configuración

No hay claves Schemastery `Config`; configura el directorio local mediante variable de entorno:

| Variable de entorno | Predeterminado | Descripción |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Raíz local de datos y `exports/` (usa `cwd` si ambas faltan) |

Más detalles en [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo sin conexión**: Cero red, cero llamadas a modelos y cero telemetría; los archivos de entrada son de solo lectura y las exportaciones están protegidas por `safeExportPath`.
- **Análisis estricto**: Rechaza `MWh`, blancos o valores no finitos (`E_GHG_UNIT_MISMATCH`) y archivos >50.000 filas (`E_GHG_BILL_INCOMPLETE`); `ghg_ingest_pdf` no realiza OCR sobre PDFs escaneados.
- **Alcance Alpha y sin aseguramiento**: Validado solo con datos sintéticos públicos; ESRS E1 cubre Alcance 2 (Alcance 1/3 no importado aparece como `not in boundary`) y no sustituye una verificación externa acreditada.

## Compatibilidad

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado al modo PTC predeterminado de `0.4.1-alpha.1`) · License: Apache-2.0

Dependencias en tiempo de ejecución: `fflate`, `pdfjs-dist`, `zod`. Requiere servicios `tools` y `storageDomain`.

## Extensiones y uso avanzado

- **Inventario anual multisede**: Asigna un `facility_id` único (`[A-Za-z0-9._-]`) por planta y usa `ghg_period_coverage` para detectar meses faltantes.
- **Factores regionales**: Importa factores oficiales con `ghg_factor_import` y pásalos por `factor_id` a `ghg_calculate`.

## Preguntas frecuentes

**¿`ghg_ingest` convierte automáticamente MWh a kWh?**
No. Devuelve `E_GHG_UNIT_MISMATCH` en lugar de asumir unidades; convierte primero los valores a kWh.

**¿Puede leer facturas eléctricas en PDF escaneadas?**
No. `ghg_ingest_pdf` solo extrae texto incrustado y no incluye OCR; convierte primero las facturas escaneadas a CSV `date,kwh`.

**¿El paquete ESRS E1 exportado sirve directamente para divulgación formal o auditoría?**
No. Es una herramienta `alpha` de papeles de trabajo de Alcance 2 con factores públicos de referencia y no sustituye un aseguramiento acreditado.

## Ecosistema e interoperabilidad

`dsh-ghg` forma parte de la suite PerryLink DSH y se integra con `dsh-excel-reconcile`, `dsh-deliverables` y `dsh-audit-log`. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo licencia [Apache-2.0](LICENSE). Complemento comunitario, no afiliado a DeepSeek.
