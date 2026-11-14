export type Step = 'home' | 'patient' | 'prescription' | 'results';

export type Medicine = {
  id: string;
  displayName: string;
  genericName: string;
  brands: string[];
  ingredients: string[];
  synonyms: string[];
  rxNormId: string | null;
  umlsId: string | null;
  dosageForm: string | null;
  strength: string | null;
  provenance: Provenance;
  category: string;
};

export type Provenance = {
  sourceName: string;
  sourceRecord: string | null;
  sourceUrl: string | null;
  retrievedAt: string | null;
  verificationStatus: 'demo' | 'verified' | 'unverified';
  notes: string;
};

export type Patient = {
  name: string;
  age: string;
  sex?: string;
  allergies?: string;
  notes: string;
};

export type MedicationDirection = {
  tabletsPerDose: number;
  dosesPerDay: number;
  beforeFood: boolean;
  afterFood: boolean;
  route?: string;
  durationDays?: number;
  startDate?: string;
  notes?: string;
};

export type Interaction = {
  id: string;
  left: Medicine;
  right: Medicine;
  severity?: 'major' | 'moderate' | 'minor';
  evidence: string;
  source?: string;
  status: 'demonstration' | 'evidence-backed' | 'incomplete' | 'no-match';
  explanation: string;
  provenance: Provenance;
};

export type DuplicateIngredient = {
  ingredient: string;
  medicines: Medicine[];
};
