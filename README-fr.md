# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin hors ligne de comptabilité carbone Scope 2 (électricité) pour DeepSeek Harness (DSH). Ingère des CSV et PDF à couche texte, calcule les émissions tCO2e basées sur la localisation, vérifie chaque ligne, contrôle la couverture sur 12 mois et exporte localement des feuilles de travail à 3 onglets et des classeurs ESRS E1 partiels à 4 onglets.

![Carte d'outils dsh-ghg](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## Présentation

`dsh-ghg` enregistre 13 outils hors ligne (`ghg_*`) couvrant l'import de périmètres de sites, l'ingestion de CSV (jusqu'à 50 000 lignes) et de PDF texte (`pdfjs-dist`, sans OCR), le calcul basé sur la localisation (`kWh × factor_value_kg_per_kwh ÷ 1000`) avec le facteur public de référence `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) ou des facteurs personnalisés versionnés, la vérification ligne par ligne, les classeurs `.xlsx` à 3 onglets, les packs ESRS E1 partiels à 4 onglets, le contrôle de couverture annuelle et l'agrégation Scope 3 en 15 catégories du GHG Protocol. Actuellement en phase `alpha` avec des jeux synthétiques publics.

## Démarrage rapide

1. Installez le plugin dans votre profil DSH :

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. Compilez et lancez l'exemple synthétique fourni (attend `quickstart ok`) :

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. Appelez `ghg_facility_import`, `ghg_ingest` (ou `ghg_ingest_pdf`), `ghg_calculate` et `ghg_verify_row`, puis exportez votre feuille de travail ou pack ESRS E1 partiel (exemple : `samples/quickstart/input/electricity-2026.csv`).

![Sortie de démarrage rapide dsh-ghg](docs/assets/quickstart.png)

## Fonctionnalités clés

- **Ingestion électrique stricte** : `ghg_ingest` vérifie les en-têtes `date`/`month` + `kwh` et la limite de 50 000 lignes, rejette `MWh` et les valeurs vides ou non finies en enregistrant `evidence_sha256` ; `ghg_ingest_pdf` extrait la couche texte via `pdfjs-dist`.
- **Facteurs d'émission par défaut et versionnés** : Fourni avec `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) et prend en charge les facteurs personnalisés via `ghg_factor_import` et `ghg_match_factor`.
- **Vérification ligne par ligne** : `ghg_verify_row` recalcule chaque ligne selon son facteur lié, passe les lignes sans écart à `verified` et signale les écarts avec `E_GHG_RECALC_MISMATCH`.
- **Exports de travail et ESRS E1 partiel** : `ghg_export_workpaper` produit un `.xlsx` à 3 onglets ; `ghg_export_esrs_pack` produit un classeur ESRS E1 partiel à 4 onglets ; `ghg_export_esrs` produit un résumé CSV.
- **Couverture et synthèse Scope 3** : `ghg_period_coverage` contrôle la couverture sur 12 mois ; `ghg_scope3_summary` agrège les 15 catégories GHG Protocol en remontant les anomalies `issues`.

## Fonctionnement

![Diagramme de flux dsh-ghg](docs/assets/dsh-ghg-flow-v5-light.svg)

L'état est stocké localement dans le domaine `ghg` (v1) sur 5 tables (`facilities`, `activities`, `lines`, `factors`, `scopes`). Après calcul et vérification ligne par ligne, les exports sont écrits dans `<racine>/exports/` sous protection `safeExportPath`. Aucun appel réseau ni modèle ; les fichiers sources restent intacts.

## Commandes, outils et interface

Ce plugin enregistre 13 outils `ghg_*` (R0 lecture seule, R1 écriture locale), sans Web UI ni commande slash :

| Outil | Niveau de risque | Rôle |
| --- | --- | --- |
| `ghg_facility_import` | R1 | Importer les métadonnées de sites (`id`/`name`/`site`/`region`) |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | Ingérer des CSV d'électricité ou PDF texte (sans OCR) |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | Consulter le facteur actif ou importer des facteurs personnalisés versionnés |
| `ghg_scope_import` | R1 | Importer des chiffres Scope 1/3 publics/synthétiques pour les packs ESRS partiels |
| `ghg_calculate` / `ghg_verify_row` | R1 | Calculer les lignes tCO2e et vérifier chaque ligne (`verified`) |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | Exporter feuille de travail 3 onglets, CSV ESRS E1 et pack partiel 4 onglets |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | Contrôler la couverture 12 mois et agréger le Scope 3 sur 15 catégories |

Voir [docs/configuration.md](docs/configuration.md) pour la référence complète et les codes d'erreur.

## Configuration

Aucune clé Schemastery `Config` ; configurez la racine locale via une variable d'environnement :

| Variable d'environnement | Valeur par défaut | Description |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | Racine locale des données et `exports/` (`cwd` si non définie) |

Voir [docs/configuration.md](docs/configuration.md) pour plus de détails.

## Limites de sécurité, permissions et restrictions connues

- **100 % hors ligne** : Zéro requête réseau, zéro appel de modèle, zéro télémétrie ; fichiers d'entrée en lecture seule et exports protégés par `safeExportPath`.
- **Analyse stricte** : Rejette `MWh`, valeurs vides ou non finies (`E_GHG_UNIT_MISMATCH`) et fichiers > 50 000 lignes (`E_GHG_BILL_INCOMPLETE`) ; `ghg_ingest_pdf` n'effectue pas d'OCR sur les PDF scannés.
- **Portée Alpha sans assurance** : Validé uniquement sur des jeux synthétiques publics ; ESRS E1 couvre le Scope 2 (Scope 1/3 non importé marqué `not in boundary`) et ne remplace pas un audit externe accrédité.

## Compatibilité

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC par défaut de `0.4.1-alpha.1`) · License: Apache-2.0

Dépendances d'exécution : `fflate`, `pdfjs-dist`, `zod`. Requiert les services hôtes `tools` et `storageDomain`.

## Extensions et usage avancé

- **Inventaire annuel multi-sites** : Attribuez un `facility_id` unique (`[A-Za-z0-9._-]`) par site et utilisez `ghg_period_coverage` pour repérer les mois manquants.
- **Facteurs régionaux** : Importez des facteurs officiels avec `ghg_factor_import` et passez `factor_id` à `ghg_calculate`.

## FAQ

**`ghg_ingest` convertit-il automatiquement les MWh en kWh ?**
Non. Il renvoie `E_GHG_UNIT_MISMATCH` plutôt que de deviner l'unité ; convertissez d'abord en kWh.

**Peut-il lire des factures PDF scannées ?**
Non. `ghg_ingest_pdf` extrait uniquement le texte intégré sans OCR ; convertissez les scans en CSV `date,kwh`.

**Le pack ESRS E1 exporté est-il prêt pour une publication réglementaire ou un audit ?**
Non. C'est un outil `alpha` de pré-inventaire Scope 2 utilisant des facteurs publics de référence et ne remplace pas une assurance accréditée.

## Écosystème et interopérabilité

`dsh-ghg` appartient à la suite PerryLink DSH et s'associe à `dsh-excel-reconcile`, `dsh-deliverables` et `dsh-audit-log`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE). Plugin communautaire, non affilié à DeepSeek.
