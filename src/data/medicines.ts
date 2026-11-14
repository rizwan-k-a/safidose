import type { Interaction, Medicine, Provenance } from '../types.ts';

const demoProvenance: Provenance = {
  sourceName: 'Safidose demonstration dataset',
  sourceRecord: null,
  sourceUrl: null,
  retrievedAt: null,
  verificationStatus: 'demo',
  notes: 'Synthetic demonstration metadata. Not externally verified and not suitable for clinical decisions.',
};

const medicine = (
  id: string,
  genericName: string,
  brands: string[],
  ingredient: string,
  category: string,
): Medicine => ({
  id,
  displayName: genericName,
  genericName,
  brands,
  ingredients: [ingredient],
  synonyms: [],
  rxNormId: null,
  umlsId: null,
  dosageForm: null,
  strength: null,
  provenance: demoProvenance,
  category,
});

export const medicines: Medicine[] = [
  medicine('warfarin', 'Warfarin', ['Coumadin', 'Jantoven'], 'Warfarin sodium', 'Anticoagulant'),
  medicine('aspirin', 'Aspirin', ['Bayer', 'Ecosprin'], 'Acetylsalicylic acid', 'Antiplatelet'),
  medicine('ibuprofen', 'Ibuprofen', ['Advil', 'Brufen'], 'Ibuprofen', 'NSAID'),
  medicine('metformin', 'Metformin', ['Glucophage', 'Metlong'], 'Metformin hydrochloride', 'Antidiabetic'),
  medicine('lisinopril', 'Lisinopril', ['Prinivil', 'Zestril'], 'Lisinopril', 'ACE inhibitor'),
  medicine('amlodipine', 'Amlodipine', ['Norvasc', 'Amlong'], 'Amlodipine besylate', 'Calcium channel blocker'),
  medicine('simvastatin', 'Simvastatin', ['Zocor', 'Simvotin'], 'Simvastatin', 'Statin'),
  medicine('amoxicillin', 'Amoxicillin', ['Amoxil', 'Mox'], 'Amoxicillin', 'Antibiotic'),
  medicine('azithromycin', 'Azithromycin', ['Zithromax', 'Azithral'], 'Azithromycin', 'Antibiotic'),
  medicine('omeprazole', 'Omeprazole', ['Prilosec', 'Omez'], 'Omeprazole', 'Proton pump inhibitor'),
  medicine('sertraline', 'Sertraline', ['Zoloft', 'Serta'], 'Sertraline hydrochloride', 'SSRI'),
  medicine('cetirizine', 'Cetirizine', ['Zyrtec', 'Okacet'], 'Cetirizine hydrochloride', 'Antihistamine'),
  medicine('paracetamol', 'Paracetamol', ['Dolo', 'Crocin', 'Calpol'], 'Paracetamol', 'Pain and fever'),
  medicine('naproxen', 'Naproxen', ['Naprosyn'], 'Naproxen', 'NSAID'),
  medicine('diclofenac', 'Diclofenac', ['Voveran'], 'Diclofenac sodium', 'NSAID'),
  medicine('tramadol', 'Tramadol', ['Ultram'], 'Tramadol hydrochloride', 'Analgesic'),
  medicine('clavulanate-amoxicillin', 'Amoxicillin and clavulanate', ['Augmentin'], 'Amoxicillin; clavulanic acid', 'Antibiotic'),
  medicine('cefixime', 'Cefixime', ['Taxim-O'], 'Cefixime', 'Antibiotic'),
  medicine('doxycycline', 'Doxycycline', ['Doxy-1'], 'Doxycycline hyclate', 'Antibiotic'),
  medicine('ciprofloxacin', 'Ciprofloxacin', ['Cifran'], 'Ciprofloxacin hydrochloride', 'Antibiotic'),
  medicine('metronidazole', 'Metronidazole', ['Flagyl'], 'Metronidazole', 'Antibiotic'),
  medicine('glimepiride', 'Glimepiride', ['Amaryl'], 'Glimepiride', 'Antidiabetic'),
  medicine('sitagliptin', 'Sitagliptin', ['Januvia'], 'Sitagliptin phosphate', 'Antidiabetic'),
  medicine('empagliflozin', 'Empagliflozin', ['Jardiance'], 'Empagliflozin', 'Antidiabetic'),
  medicine('insulin-glargine', 'Insulin glargine', ['Lantus'], 'Insulin glargine', 'Antidiabetic'),
  medicine('losartan', 'Losartan', ['Losar'], 'Losartan potassium', 'ARB'),
  medicine('telmisartan', 'Telmisartan', ['Telma'], 'Telmisartan', 'ARB'),
  medicine('valsartan', 'Valsartan', ['Valzaar'], 'Valsartan potassium', 'ARB'),
  medicine('atenolol', 'Atenolol', ['Tenormin'], 'Atenolol', 'Beta blocker'),
  medicine('metoprolol', 'Metoprolol', ['Metolar'], 'Metoprolol succinate', 'Beta blocker'),
  medicine('hydrochlorothiazide', 'Hydrochlorothiazide', ['Aquazide'], 'Hydrochlorothiazide', 'Diuretic'),
  medicine('furosemide', 'Furosemide', ['Lasix'], 'Furosemide', 'Diuretic'),
  medicine('atorvastatin', 'Atorvastatin', ['Atorva'], 'Atorvastatin calcium', 'Statin'),
  medicine('rosuvastatin', 'Rosuvastatin', ['Rosuvas'], 'Rosuvastatin calcium', 'Statin'),
  medicine('clopidogrel', 'Clopidogrel', ['Plavix'], 'Clopidogrel bisulfate', 'Antiplatelet'),
  medicine('apixaban', 'Apixaban', ['Eliquis'], 'Apixaban', 'Anticoagulant'),
  medicine('rivaroxaban', 'Rivaroxaban', ['Xarelto'], 'Rivaroxaban', 'Anticoagulant'),
  medicine('pantoprazole', 'Pantoprazole', ['Pantocid'], 'Pantoprazole sodium', 'Proton pump inhibitor'),
  medicine('esomeprazole', 'Esomeprazole', ['Nexium'], 'Esomeprazole magnesium', 'Proton pump inhibitor'),
  medicine('famotidine', 'Famotidine', ['Famocid'], 'Famotidine', 'H2 blocker'),
  medicine('domperidone', 'Domperidone', ['Domstal'], 'Domperidone', 'Gastrointestinal'),
  medicine('ondansetron', 'Ondansetron', ['Emeset'], 'Ondansetron hydrochloride', 'Antiemetic'),
  medicine('levocetirizine', 'Levocetirizine', ['Levocet'], 'Levocetirizine dihydrochloride', 'Antihistamine'),
  medicine('fexofenadine', 'Fexofenadine', ['Allegra'], 'Fexofenadine hydrochloride', 'Antihistamine'),
  medicine('montelukast', 'Montelukast', ['Montair'], 'Montelukast sodium', 'Respiratory'),
  medicine('salbutamol', 'Salbutamol', ['Asthalin'], 'Salbutamol sulfate', 'Respiratory'),
  medicine('budesonide', 'Budesonide', ['Budecort'], 'Budesonide', 'Respiratory'),
  medicine('levothyroxine', 'Levothyroxine', ['Thyronorm'], 'Levothyroxine sodium', 'Thyroid'),
  medicine('carbamazepine', 'Carbamazepine', ['Tegretol'], 'Carbamazepine', 'Neurological'),
  medicine('gabapentin', 'Gabapentin', ['Neurontin'], 'Gabapentin', 'Neurological'),
  medicine('pregabalin', 'Pregabalin', ['Lyrica'], 'Pregabalin', 'Neurological'),
  medicine('fluoxetine', 'Fluoxetine', ['Prozac'], 'Fluoxetine hydrochloride', 'SSRI'),
  medicine('escitalopram', 'Escitalopram', ['Nexito'], 'Escitalopram oxalate', 'SSRI'),
  medicine('clonazepam', 'Clonazepam', ['Clonotril'], 'Clonazepam', 'Anxiolytic'),
  medicine('vitamin-d3', 'Cholecalciferol', ['Uprise-D3'], 'Cholecalciferol', 'Supplement'),
];

const pairKey = (a: string, b: string) => [a, b].sort().join(':');

const interactionRecords: Record<string, Omit<Interaction, 'id' | 'left' | 'right'>> = {
  [pairKey('warfarin', 'aspirin')]: {
    severity: 'major',
    status: 'demonstration',
    evidence: 'Illustrative demonstration finding: this pair is included to show how a higher-concern result is displayed.',
    explanation: 'This is synthetic application data, not a clinically verified interaction finding.',
    provenance: demoProvenance,
  },
  [pairKey('warfarin', 'ibuprofen')]: {
    severity: 'major',
    status: 'demonstration',
    evidence: 'Illustrative demonstration finding: this pair is included to show how a higher-concern result is displayed.',
    explanation: 'This is synthetic application data, not a clinically verified interaction finding.',
    provenance: demoProvenance,
  },
  [pairKey('lisinopril', 'ibuprofen')]: {
    severity: 'moderate',
    status: 'demonstration',
    evidence: 'Illustrative demonstration finding: this pair is included to show how a moderate result is displayed.',
    explanation: 'This is synthetic application data, not a clinically verified interaction finding.',
    provenance: demoProvenance,
  },
};

export function analysePairs(selected: Medicine[]): Interaction[] {
  const findings: Interaction[] = [];
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      const left = selected[i];
      const right = selected[j];
      const record = interactionRecords[pairKey(left.id, right.id)];
      findings.push({
        id: `${left.id}-${right.id}`,
        left,
        right,
        ...(record ?? {
          status: 'incomplete',
          evidence: 'No demonstration record is available for this pair in the local dataset.',
          explanation: 'This is not a declaration of safety. Coverage is limited and clinical judgement remains essential.',
          provenance: demoProvenance,
        }),
      });
    }
  }
  return findings;
}

export function searchMedicines(query: string): Medicine[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return medicines.slice(0, 6);
  return medicines.filter((item) =>
    [item.displayName, item.genericName, ...item.brands, ...item.ingredients, ...item.synonyms, item.category]
      .some((value) => value.toLowerCase().includes(normalized)),
  );
}

