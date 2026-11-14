import type { Medicine } from '../types.ts';
import { medicines as demoMedicines } from './medicines.ts';

export type NetworkEdgeCategory = 'green' | 'orange' | 'red' | 'neutral';

export type NetworkEdgeData = {
  id: string;
  source: string;
  target: string;
  category: NetworkEdgeCategory;
  label: string;
  evidence: string;
  explanation: string;
  isDoseSensitive?: boolean;
};

export type NetworkGraphDataset = {
  title: string;
  disclaimer: string;
  medicines: Medicine[];
  edges: NetworkEdgeData[];
};

// 7 selected demonstration medicines
export const NETWORK_MEDICINE_IDS = [
  'paracetamol',
  'cetirizine',
  'amoxicillin',
  'lisinopril',
  'ibuprofen',
  'warfarin',
  'aspirin',
] as const;

export function getNetworkMedicines(): Medicine[] {
  return NETWORK_MEDICINE_IDS.map((id) => {
    const found = demoMedicines.find((m) => m.id === id);
    if (!found) throw new Error(`Medicine ${id} not found in demo fixtures`);
    return found;
  });
}

const pairKey = (a: string, b: string) => [a, b].sort().join(':');

/**
 * 21 unique pairs between 7 medicines:
 * - 2 Green illustrative outcomes
 * - 2 Orange illustrative outcomes
 * - 3 Red illustrative outcomes
 * - 14 Neutral (no demonstrated finding / unclassified)
 */
const CLASSIFIED_EDGES: Record<string, Omit<NetworkEdgeData, 'id' | 'source' | 'target'>> = {
  // Green outcomes (2 pairs)
  [pairKey('paracetamol', 'cetirizine')]: {
    category: 'green',
    label: 'No interaction identified in this demonstration scenario.',
    evidence: 'Illustrative demonstration finding: no pharmacokinetic metabolic competition or antagonistic pharmacodynamics defined between paracetamol and cetirizine.',
    explanation: 'Demonstrates a calm green indicator for combinations with no identified interaction in this illustrative model.',
    isDoseSensitive: true,
  },
  [pairKey('amoxicillin', 'cetirizine')]: {
    category: 'green',
    label: 'No interaction identified in this demonstration scenario.',
    evidence: 'Illustrative demonstration finding: renal tubular clearance of amoxicillin proceeds without interaction with H1-receptor antagonists in this demonstration model.',
    explanation: 'Demonstrates low-concern status for co-prescribed anti-infective and antihistaminic classes.',
  },

  // Orange outcomes (2 pairs)
  [pairKey('lisinopril', 'ibuprofen')]: {
    category: 'orange',
    label: 'Caution – illustrative demonstration scenario.',
    evidence: 'Illustrative demonstration finding: concurrent NSAID administration may attenuate ACE inhibitor antihypertensive efficacy and reduce renal glomerular perfusion.',
    explanation: 'Demonstrates an amber cautionary alert indicating blood pressure and kidney function monitoring is advisable.',
  },
  [pairKey('aspirin', 'ibuprofen')]: {
    category: 'orange',
    label: 'Caution – illustrative demonstration scenario.',
    evidence: 'Illustrative demonstration finding: competitive platelet COX-1 binding by ibuprofen can attenuate the irreversible cardioprotective antiplatelet effect of aspirin.',
    explanation: 'Demonstrates timing and administration caution advisory for concurrent antiplatelet and anti-inflammatory use.',
  },

  // Red outcomes (3 pairs)
  [pairKey('warfarin', 'aspirin')]: {
    category: 'red',
    label: 'High-risk warning – illustrative demonstration scenario.',
    evidence: 'Illustrative demonstration finding: combined hypocoagulation and antiplatelet aggregation inhibition substantially elevates major bleeding and hemorrhage risk.',
    explanation: 'Demonstrates a high-risk red alert requiring clinical re-evaluation of systemic anticoagulation parameters.',
  },
  [pairKey('warfarin', 'ibuprofen')]: {
    category: 'red',
    label: 'High-risk warning – illustrative demonstration scenario.',
    evidence: 'Illustrative demonstration finding: NSAID gastrointestinal mucosal irritation compounded by systemic vitamin K antagonism produces severe upper gastrointestinal bleeding hazard.',
    explanation: 'Demonstrates a red warning indicator for medication pairs that warrant close clinical avoidance or protective co-therapy.',
  },
  [pairKey('warfarin', 'paracetamol')]: {
    category: 'red',
    label: 'High-risk warning – illustrative demonstration scenario.',
    evidence: 'Illustrative demonstration finding: sustained high paracetamol exposure may inhibit vitamin K epoxide reductase metabolism and produce elevated INR prolongation.',
    explanation: 'Demonstrates a high-risk red alert showing how analgesic selection interacts with oral anticoagulant stability.',
    isDoseSensitive: true,
  },
};

/**
 * Builds the complete 21-pair network graph dataset.
 * Total pairs = N * (N - 1) / 2 = 7 * 6 / 2 = 21.
 */
export function buildNetworkGraphData(doseEscalated = false): NetworkGraphDataset {
  const medicines = getNetworkMedicines();
  const edges: NetworkEdgeData[] = [];

  for (let i = 0; i < medicines.length; i += 1) {
    for (let j = i + 1; j < medicines.length; j += 1) {
      const source = medicines[i].id;
      const target = medicines[j].id;
      const key = pairKey(source, target);
      const classified = CLASSIFIED_EDGES[key];

      if (classified) {
        let category = classified.category;
        let explanation = classified.explanation;

        // If dose is escalated, paracetamol edges reflect the dose-escalation demonstration
        if (doseEscalated && classified.isDoseSensitive) {
          if (key === pairKey('paracetamol', 'cetirizine')) {
            category = 'orange';
            explanation = 'Illustrative dose warning active: Paracetamol dosage was increased above baseline parameter. Review sensitivity elevated from green to cautionary orange in this demonstration.';
          }
        }

        edges.push({
          id: `${source}-${target}`,
          source,
          target,
          category,
          label: classified.label,
          evidence: classified.evidence,
          explanation,
          isDoseSensitive: classified.isDoseSensitive,
        });
      } else {
        edges.push({
          id: `${source}-${target}`,
          source,
          target,
          category: 'neutral',
          label: 'No demonstrated finding / unclassified in this model.',
          evidence: `Illustrative demonstration pair: ${medicines[i].genericName} × ${medicines[j].genericName} has no flagged demonstration record in this 7-drug network model.`,
          explanation: 'Absence of a flagged link is not a clinical declaration of safety. Unclassified pair in this 21-pair demonstration topology.',
        });
      }
    }
  }

  return {
    title: 'Safidose Drug Interaction Network Graph',
    disclaimer: 'Illustrative interaction network – synthetic demonstration data.',
    medicines,
    edges,
  };
}

export function computeNetworkStats(medicines: Medicine[], edges: NetworkEdgeData[]) {
  const n = medicines.length;
  const possiblePairs = Math.round((n * (n - 1)) / 2);
  const green = edges.filter((e) => e.category === 'green').length;
  const orange = edges.filter((e) => e.category === 'orange').length;
  const red = edges.filter((e) => e.category === 'red').length;
  const other = possiblePairs - (green + orange + red);

  return {
    medicinesCount: n,
    possiblePairs,
    greenOutcomes: green,
    orangeOutcomes: orange,
    redOutcomes: red,
    otherPairs: other,
  };
}

