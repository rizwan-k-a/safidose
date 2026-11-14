# Known limitations

- RxNorm and UMLS mapping is not yet executed; identifiers remain nullable and unmapped.
- MedicineNutri JSON returned HTTP 502 during this import run; its CSV is retained.
- Meilisearch is not configured in the local environment, so the API uses an explicitly documented catalog fallback.
- DDInter files contain IDs, names, and levels in this download; absent descriptions and citations remain null.
- Dosage-threshold references are not implemented. The UI must not infer clinical dose safety from pack size or quantity.
- Imported source records are not independently clinically verified. DDInter itself is incomplete and may contain errors.
