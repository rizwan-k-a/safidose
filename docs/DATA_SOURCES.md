# Safidose data sources

The local import is reproducible with `node scripts/import-real-sources.mjs`.

| Source | Local artifact | Use |
| --- | --- | --- |
| Indian Medicine Dataset | `data/raw/indian-medicine-dataset/` | Product and Indian brand search records |
| MedicineNutri | `data/raw/medicinenutri/` | Independent composition cross-check; CSV available in this run |
| PMBJP / PIB | `data/raw/pmbjp/` | Government generic-product catalogue |
| DDInter 2.0 | `data/raw/ddinter/` | Interaction reference records |

Counts, hashes, retrieval date, and unavailable downloads are recorded in `data/manifests/source-manifest.json`.
