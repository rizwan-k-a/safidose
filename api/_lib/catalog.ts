import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Interaction, Medicine } from '../../src/types.ts';
import { medicines as demoMedicines } from '../../src/data/medicines.ts';

type ImportedMedicine = {
  id: string;
  brandName: string;
  genericName: string | null;
  ingredients: string[];
  dosageForm: string | null;
  manufacturer: string | null;
  packSize: string | null;
  productStatus: string;
  source: string;
  sourceRecordId: string;
  sourceUrl: string;
  licence: string;
  retrievalDate: string;
  sourceVersion: string;
  verificationStatus: string;
};

type ImportedInteraction = {
  id: string;
  drugA: string;
  drugB: string;
  severity: string | null;
  description: string | null;
  sourceFile: string;
  sourceLicence: string;
  sourceUrl: string;
  retrievalDate: string;
};

let medicineCache: Medicine[] | undefined;
let interactionCache: ImportedInteraction[] | undefined;

function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), relativePath), 'utf8')) as T;
}

function toMedicine(record: ImportedMedicine): Medicine {
  return {
    id: record.id,
    displayName: record.brandName,
    genericName: record.genericName ?? record.brandName,
    brands: [record.brandName],
    ingredients: record.ingredients,
    synonyms: [],
    rxNormId: null,
    umlsId: null,
    dosageForm: record.dosageForm,
    strength: null,
    provenance: {
      sourceName: record.source,
      sourceRecord: record.sourceRecordId,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievalDate,
      verificationStatus: 'unverified',
      notes: `${record.licence}; ${record.productStatus}; source version ${record.sourceVersion}.`,
    },
    category: record.dosageForm ?? 'Medicine product',
  };
}

export function getCatalogMedicines() {
  medicineCache ??= readJson<ImportedMedicine[]>('data/processed/medicines.json').map(toMedicine);
  return medicineCache;
}

export function getCatalogMedicine(id: string) {
  return getCatalogMedicines().find((medicine) => medicine.id === id)
    || demoMedicines.find((medicine) => medicine.id === id);
}

export function searchCatalog(query: string) {
  const normalized = query.trim().toLowerCase();
  const results = getCatalogMedicines().filter((medicine) => !normalized
    || [medicine.displayName, medicine.genericName, ...medicine.brands, ...medicine.ingredients, ...medicine.synonyms]
      .some((value) => value.toLowerCase().includes(normalized)));
  return results.slice(0, 50);
}

function normalizedName(value: string) {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(tablets?|capsules?|injections?|syrups?|mg|ml|mcg|iu|ip|usp)\b/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

function interactionFor(left: Medicine, right: Medicine) {
  interactionCache ??= readJson<ImportedInteraction[]>('data/processed/interaction-records.json');
  const leftNames = [left.genericName, ...left.ingredients].map(normalizedName);
  const rightNames = [right.genericName, ...right.ingredients].map(normalizedName);
  const record = interactionCache.find((candidate) => {
    const a = normalizedName(candidate.drugA);
    const b = normalizedName(candidate.drugB);
    return (leftNames.includes(a) && rightNames.includes(b)) || (leftNames.includes(b) && rightNames.includes(a));
  });
  if (!record) {
    return {
      status: 'no-match' as const,
      evidence: 'No matching DDInter record was found for this pair in the imported reference dataset.',
      explanation: 'No match is not a declaration of safety. Coverage, identity normalization, and source limitations remain relevant.',
      provenance: {
        sourceName: 'DDInter 2.0',
        sourceRecord: null,
        sourceUrl: 'https://ddinter2.scbdd.com/download/',
        retrievedAt: null,
        verificationStatus: 'unverified' as const,
        notes: 'The imported DDInter files expose drug names and levels; absence of a match is not proof of safety.',
      },
    };
  }
  return {
    severity: record.severity?.toLowerCase() === 'major' ? 'major' as const : record.severity?.toLowerCase() === 'moderate' ? 'moderate' as const : 'minor' as const,
    status: 'evidence-backed' as const,
    evidence: record.description ?? 'DDInter reports an ungraded (Unknown) interaction level for this pair.',
    explanation: 'This source-backed finding requires professional review. Safidose does not recommend starting, stopping, or changing treatment.',
    provenance: {
      sourceName: 'DDInter 2.0',
      sourceRecord: record.id,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievalDate,
      verificationStatus: 'unverified' as const,
      notes: `${record.sourceLicence}; source file ${record.sourceFile}.`,
    },
  };
}

export function analyseCatalogPairs(selected: Medicine[]): Interaction[] {
  const findings: Interaction[] = [];
  for (let leftIndex = 0; leftIndex < selected.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < selected.length; rightIndex += 1) {
      const left = selected[leftIndex];
      const right = selected[rightIndex];
      findings.push({ id: `${left.id}-${right.id}`, left, right, ...interactionFor(left, right) });
    }
  }
  return findings;
}
