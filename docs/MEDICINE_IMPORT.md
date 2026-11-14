# Medicine import

Run:

```powershell
node scripts\import-real-sources.mjs
```

The script parses the retained CSV/HTML sources, writes normalized product records to `data/processed/medicines.json`, creates ingredient and alias indexes, extracts the PMBJP table, and writes DDInter records to `data/processed/interaction-records.json`.

No RxNorm or UMLS identifier is invented. Imported products are explicitly marked source-imported/unverified until a backend mapping run records matching evidence.
