import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const raw = join(root, 'data', 'raw');
const processed = join(root, 'data', 'processed');
const manifests = join(root, 'data', 'manifests');
const retrievalDate = new Date().toISOString().slice(0, 10);
mkdirSync(processed, { recursive: true });
mkdirSync(manifests, { recursive: true });

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"' && quoted && next === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      row.push(field);
      field = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && next === '\n') index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }
  if (field || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  const headers = rows.shift()?.map((header) => header.trim()) ?? [];
  return rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] ?? '').trim()])));
}

function readCsv(path) {
  return parseCsv(readFileSync(path, 'utf8'));
}

function json(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function stableId(source, value) {
  return `${source}:${createHash('sha1').update(String(value)).digest('hex').slice(0, 16)}`;
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

const indianPath = join(raw, 'indian-medicine-dataset', 'indian_medicine_data.csv');
const indianRows = readCsv(indianPath);
const medicines = indianRows
  .filter((row) => nonEmpty(row.id) && nonEmpty(row.name))
  .map((row) => ({
    id: `indian:${row.id}`,
    brandName: row.name,
    genericName: null,
    ingredients: [row.short_composition1, row.short_composition2].map(nonEmpty).filter(Boolean),
    ingredientStrengths: [row.short_composition1, row.short_composition2].map(nonEmpty).filter(Boolean),
    dosageForm: nonEmpty(row.type),
    route: null,
    manufacturer: nonEmpty(row.manufacturer_name),
    packSize: nonEmpty(row.pack_size_label),
    productStatus: row.Is_discontinued?.toLowerCase() === 'true' ? 'discontinued' : 'active',
    source: 'Indian Medicine Dataset',
    sourceRecordId: row.id,
    sourceUrl: 'https://github.com/junioralive/Indian-Medicine-Dataset',
    licence: 'MIT',
    retrievalDate,
    sourceVersion: 'main',
    verificationStatus: 'source-imported',
  }));
writeFileSync(join(processed, 'medicines.json'), JSON.stringify(medicines));

const aliases = medicines.flatMap((medicine) => [
  { medicineId: medicine.id, alias: medicine.brandName, kind: 'brand' },
  ...(medicine.manufacturer ? [{ medicineId: medicine.id, alias: medicine.manufacturer, kind: 'manufacturer' }] : []),
]);
const ingredients = [...new Set(medicines.flatMap((medicine) => medicine.ingredients.map((value) => value.toLowerCase())))].map((name) => ({
  id: stableId('ingredient', name),
  name,
  source: 'Indian Medicine Dataset',
  verificationStatus: 'source-imported',
}));
writeFileSync(join(processed, 'medicine-aliases.json'), JSON.stringify(aliases));
writeFileSync(join(processed, 'ingredients.json'), JSON.stringify(ingredients));
writeFileSync(join(processed, 'medicine-identifiers.json'), JSON.stringify(medicines.map((medicine) => ({
  medicineId: medicine.id,
  rxNormId: null,
  umlsId: null,
  mappingStatus: 'unmapped',
}))));

const interactionRecords = [];
for (const code of ['A', 'B', 'D', 'H', 'L', 'P', 'R', 'V']) {
  const file = `ddinter_downloads_code_${code}.csv`;
  for (const row of readCsv(join(raw, 'ddinter', file))) {
    if (!row.DDInterID_A || !row.DDInterID_B || !row.Drug_A || !row.Drug_B) continue;
    interactionRecords.push({
      id: `${row.DDInterID_A}:${row.DDInterID_B}`,
      drugA: row.Drug_A,
      drugB: row.Drug_B,
      ddinterIdA: row.DDInterID_A,
      ddinterIdB: row.DDInterID_B,
      severity: nonEmpty(row.Level),
      description: null,
      management: null,
      mechanism: null,
      citation: null,
      sourceFile: file,
      sourceLicence: 'CC BY-NC-SA 4.0',
      sourceUrl: `https://ddinter2.scbdd.com/static/media/download/${file}`,
      retrievalDate,
    });
  }
}
writeFileSync(join(processed, 'interaction-records.json'), JSON.stringify(interactionRecords));

const medicineNutriRows = readCsv(join(raw, 'medicinenutri', 'medicinenutri-brand-compositions.csv'));
const pmbjpHtml = readFileSync(join(raw, 'pmbjp', 'pib-prid-2224371.html'), 'utf8');
const table = pmbjpHtml.match(/<tbody>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
const pmbjpRows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/gi)].map((match) => [...match[1].matchAll(/<td[\s\S]*?>([\s\S]*?)<\/td>/gi)].map((cell) => cell[1].replace(/<[^>]+>/g, '').replace(/&[#a-z0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim())).filter((row) => row.length >= 4 && /^\d+$/.test(row[0]) && Number(row[0]) <= 2110);
const pmbjpCsv = ['serial_number,drug_code,generic_name,unit_size', ...pmbjpRows.map((row) => row.slice(0, 4).map((value) => `"${value.replaceAll('"', '""')}"`).join(','))].join('\n');
writeFileSync(join(raw, 'pmbjp', 'pmbjp-generic-medicines.csv'), `${pmbjpCsv}\n`);

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const manifest = {
  generatedAt: new Date().toISOString(),
  sources: [
    { name: 'Indian Medicine Dataset', url: 'https://raw.githubusercontent.com/junioralive/Indian-Medicine-Dataset/main/DATA/indian_medicine_data.csv', licence: 'MIT', rawRows: indianRows.length, importedRows: medicines.length, sha256: sha256(indianPath) },
    { name: 'MedicineNutri brand compositions', url: 'https://medicinenutri.com/data/medicinenutri-brand-compositions.csv', licence: 'CC BY 4.0', rawRows: medicineNutriRows.length, importedRows: medicineNutriRows.length, note: 'CSV downloaded; JSON endpoint returned HTTP 502 during retrieval.' },
    { name: 'PMBJP official list', url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2224371&lang=1&reg=1', licence: 'Government publication; source terms apply', rawRows: pmbjpRows.length, importedRows: pmbjpRows.length, sourcePublicationDate: '2025-12-31' },
    { name: 'DDInter 2.0', url: 'https://ddinter2.scbdd.com/download/', licence: 'CC BY-NC-SA 4.0', importedRows: interactionRecords.length },
  ],
  totals: { medicines: medicines.length, ingredients: ingredients.length, aliases: aliases.length, interactions: interactionRecords.length, medicineNutriRows: medicineNutriRows.length, pmbjpRows: pmbjpRows.length },
};
writeFileSync(join(manifests, 'source-manifest.json'), JSON.stringify(manifest, null, 2));
writeFileSync(join(manifests, 'import-report.json'), JSON.stringify({
  ...manifest.totals,
  duplicateProducts: medicines.length - new Set(medicines.map((medicine) => `${medicine.brandName.toLowerCase()}|${medicine.manufacturer?.toLowerCase() ?? ''}|${medicine.packSize ?? ''}`)).size,
  discontinuedRecords: medicines.filter((medicine) => medicine.productStatus === 'discontinued').length,
  unresolvedMappings: medicines.length,
  conflicts: null,
  notes: ['The Indian Medicine Dataset is source-imported and not independently clinically verified.', 'DDInter descriptions, mechanisms, management, and citations are null because the downloaded files expose only IDs, drug names, and Level.'],
}, null, 2));
console.log(JSON.stringify(manifest.totals));
