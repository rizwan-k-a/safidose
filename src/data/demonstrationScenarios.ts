import type { Interaction, MedicationDirection, Medicine, Provenance } from '../types.ts';
import { medicines as demoMedicines } from './medicines.ts';

export type DemonstrationOutcome = 'green' | 'orange' | 'red';

export type DoseWarningState = {
  isTriggered: boolean;
  medicineName: string;
  initialDoseText: string;
  currentDoseText: string;
  warningLabel: string;
  explanation: string;
};

export type DemonstrationScenario = {
  id: string;
  title: string;
  category: 'Lower-concern demonstration' | 'Caution demonstration' | 'High-risk demonstration' | 'Dose demonstration';
  outcome: DemonstrationOutcome;
  badgeLabel: string;
  clinicalContext: string;
  medicineIds: string[];
  initialDirections: Record<string, MedicationDirection>;
  doseRule?: {
    medicineId: string;
    thresholdUnitsPerDose: number;
    thresholdDosesPerDay: number;
    warningLabel: string;
    warningExplanation: string;
  };
  findingTemplates: Array<{
    pair: [string, string];
    severity: 'minor' | 'moderate' | 'major';
    outcome: DemonstrationOutcome;
    label: string;
    evidence: string;
    explanation: string;
  }>;
};

const demoProvenance: Provenance = {
  sourceName: 'Safidose demonstration dataset',
  sourceRecord: null,
  sourceUrl: null,
  retrievedAt: null,
  verificationStatus: 'demo',
  notes: 'Illustrative demonstration scenario. Synthetic decision support data, not a clinically verified interaction.',
};

function getMedicine(id: string): Medicine {
  const found = demoMedicines.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Demo medicine "${id}" is not defined in demo fixtures.`);
  }
  return found;
}

export const demonstrationScenarios: DemonstrationScenario[] = [
  // 1. Lower-concern demonstration (Example 1) - Green
  {
    id: 'demo-green-1',
    title: 'Paracetamol & Cetirizine',
    category: 'Lower-concern demonstration',
    outcome: 'green',
    badgeLabel: 'No interaction identified in this demonstration scenario.',
    clinicalContext: 'Commonly co-prescribed for viral upper respiratory illness (analgesic/antipyretic with second-generation antihistamine).',
    medicineIds: ['paracetamol', 'cetirizine'],
    initialDirections: {
      paracetamol: { tabletsPerDose: 1, dosesPerDay: 2, beforeFood: false, afterFood: true },
      cetirizine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    },
    findingTemplates: [
      {
        pair: ['paracetamol', 'cetirizine'],
        severity: 'minor',
        outcome: 'green',
        label: 'No interaction identified in this demonstration scenario.',
        evidence: 'Illustrative demonstration finding: no pharmacokinetic metabolic competition or pharmacodynamic antagonism is defined between paracetamol and cetirizine in this demonstration scenario.',
        explanation: 'No interaction identified in this demonstration scenario. Demonstrates how pairs without flagged overlapping metabolic pathways are rendered with a green status indicator. An absent finding is not a clinical guarantee of safety.',
      },
    ],
  },

  // 2. Lower-concern demonstration (Example 2) - Green
  {
    id: 'demo-green-2',
    title: 'Amoxicillin & Cetirizine',
    category: 'Lower-concern demonstration',
    outcome: 'green',
    badgeLabel: 'No interaction identified in this demonstration scenario.',
    clinicalContext: 'Standard aminopenicillin antibiotic co-administered with a non-sedating H1 antihistamine for concurrent allergic and bacterial symptoms.',
    medicineIds: ['amoxicillin', 'cetirizine'],
    initialDirections: {
      amoxicillin: { tabletsPerDose: 1, dosesPerDay: 2, beforeFood: false, afterFood: true },
      cetirizine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    },
    findingTemplates: [
      {
        pair: ['amoxicillin', 'cetirizine'],
        severity: 'minor',
        outcome: 'green',
        label: 'No interaction identified in this demonstration scenario.',
        evidence: 'Illustrative demonstration finding: amoxicillin is renally eliminated via glomerular filtration and tubular secretion without significant interaction with H1-receptor antagonists in this demonstration model.',
        explanation: 'No interaction identified in this demonstration scenario. Demonstrates the calm, low-concern green visual state for unrelated therapeutic classes. Clinical verification remains essential.',
      },
    ],
  },

  // 3. Caution demonstration (Example 1) - Orange
  {
    id: 'demo-orange-1',
    title: 'Lisinopril & Ibuprofen',
    category: 'Caution demonstration',
    outcome: 'orange',
    badgeLabel: 'Caution – illustrative demonstration scenario.',
    clinicalContext: 'ACE inhibitor antihypertensive combined with a non-steroidal anti-inflammatory drug (NSAID).',
    medicineIds: ['lisinopril', 'ibuprofen'],
    initialDirections: {
      lisinopril: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      ibuprofen: { tabletsPerDose: 1, dosesPerDay: 2, beforeFood: false, afterFood: true },
    },
    findingTemplates: [
      {
        pair: ['lisinopril', 'ibuprofen'],
        severity: 'moderate',
        outcome: 'orange',
        label: 'Caution – illustrative demonstration scenario.',
        evidence: 'Illustrative demonstration finding: concurrent NSAID administration may attenuate the antihypertensive effect of ACE inhibitors and produce additive reduction in renal blood flow.',
        explanation: 'Caution – illustrative demonstration scenario. This scenario demonstrates an amber/orange advisory state for concurrent therapy that warrants blood pressure monitoring and renal hemodynamic review.',
      },
    ],
  },

  // 4. Caution demonstration (Example 2) - Orange
  {
    id: 'demo-orange-2',
    title: 'Amlodipine & Simvastatin',
    category: 'Caution demonstration',
    outcome: 'orange',
    badgeLabel: 'Caution – illustrative demonstration scenario.',
    clinicalContext: 'Dihydropyridine calcium channel blocker combined with a CYP3A4-metabolized HMG-CoA reductase inhibitor.',
    medicineIds: ['amlodipine', 'simvastatin'],
    initialDirections: {
      amlodipine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      simvastatin: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    },
    findingTemplates: [
      {
        pair: ['amlodipine', 'simvastatin'],
        severity: 'moderate',
        outcome: 'orange',
        label: 'Caution – illustrative demonstration scenario.',
        evidence: 'Illustrative demonstration finding: amlodipine exerts modest CYP3A4 inhibition, potentially elevating simvastatin serum concentration and statin-associated muscle exposure.',
        explanation: 'Caution – illustrative demonstration scenario. Demonstrates how metabolic competition triggers a cautionary orange alert advising dosage titration and clinical vigilance.',
      },
    ],
  },

  // 5. High-risk demonstration (Example 1) - Red
  {
    id: 'demo-red-1',
    title: 'Warfarin & Aspirin',
    category: 'High-risk demonstration',
    outcome: 'red',
    badgeLabel: 'High-risk warning – illustrative demonstration scenario.',
    clinicalContext: 'Vitamin K antagonist oral anticoagulant combined with an antiplatelet cyclooxygenase inhibitor.',
    medicineIds: ['warfarin', 'aspirin'],
    initialDirections: {
      warfarin: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      aspirin: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: true },
    },
    findingTemplates: [
      {
        pair: ['warfarin', 'aspirin'],
        severity: 'major',
        outcome: 'red',
        label: 'High-risk warning – illustrative demonstration scenario.',
        evidence: 'Illustrative demonstration finding: dual antihemostatic mechanism significantly amplifies the risk of major upper gastrointestinal and systemic hemorrhage.',
        explanation: 'High-risk warning – illustrative demonstration scenario. Demonstrates a high-risk red alert state requiring urgent clinical review and INR/bleeding risk evaluation.',
      },
    ],
  },

  // 6. High-risk demonstration (Example 2) - Red
  {
    id: 'demo-red-2',
    title: 'Warfarin & Ibuprofen',
    category: 'High-risk demonstration',
    outcome: 'red',
    badgeLabel: 'High-risk warning – illustrative demonstration scenario.',
    clinicalContext: 'Oral anticoagulant combined with a non-selective NSAID.',
    medicineIds: ['warfarin', 'ibuprofen'],
    initialDirections: {
      warfarin: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      ibuprofen: { tabletsPerDose: 1, dosesPerDay: 2, beforeFood: false, afterFood: true },
    },
    findingTemplates: [
      {
        pair: ['warfarin', 'ibuprofen'],
        severity: 'major',
        outcome: 'red',
        label: 'High-risk warning – illustrative demonstration scenario.',
        evidence: 'Illustrative demonstration finding: NSAID-mediated gastric mucosal erosion combined with anticoagulant hypocoagulability creates severe gastrointestinal bleeding risk.',
        explanation: 'High-risk warning – illustrative demonstration scenario. Demonstrates the red warning indicator for combinations typically avoided or requiring close gastroprotective co-therapy.',
      },
    ],
  },

  // 7. High-risk demonstration (Example 3) - Red
  {
    id: 'demo-red-3',
    title: 'Tramadol & Sertraline',
    category: 'High-risk demonstration',
    outcome: 'red',
    badgeLabel: 'High-risk warning – illustrative demonstration scenario.',
    clinicalContext: 'Dual-action opioid and serotonin reuptake inhibitor combined with a selective serotonin reuptake inhibitor (SSRI).',
    medicineIds: ['tramadol', 'sertraline'],
    initialDirections: {
      tramadol: { tabletsPerDose: 1, dosesPerDay: 2, beforeFood: false, afterFood: false },
      sertraline: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    },
    findingTemplates: [
      {
        pair: ['tramadol', 'sertraline'],
        severity: 'major',
        outcome: 'red',
        label: 'High-risk warning – illustrative demonstration scenario.',
        evidence: 'Illustrative demonstration finding: dual serotonergic stimulation increases the risk of serotonin syndrome and lowers the central seizure threshold.',
        explanation: 'High-risk warning – illustrative demonstration scenario. Demonstrates a high-priority red alert highlighting overlapping pharmacodynamic toxicity mechanisms.',
      },
    ],
  },

  // 8. Controlled Dose Increase Demonstration
  {
    id: 'demo-dose-increase',
    title: 'Paracetamol Dose Escalation',
    category: 'Dose demonstration',
    outcome: 'green', // Default at 1 unit/dose
    badgeLabel: 'No interaction identified in this demonstration scenario.',
    clinicalContext: 'Demonstrates how modifying medicine dosage activates a dynamic illustrative dose warning threshold.',
    medicineIds: ['paracetamol', 'cetirizine'],
    initialDirections: {
      paracetamol: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
      cetirizine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    },
    doseRule: {
      medicineId: 'paracetamol',
      thresholdUnitsPerDose: 1,
      thresholdDosesPerDay: 2,
      warningLabel: 'Illustrative dose warning – not a clinically validated threshold.',
      warningExplanation: 'Demonstration rule triggered: Paracetamol dosage was increased above the baseline demonstration parameter (initial: 1 unit/dose, 1 time/day). This demonstrates how dosage adjustments can alter review sensitivity and trigger advisory states in Safidose without establishing a medical dose limit.',
    },
    findingTemplates: [
      {
        pair: ['paracetamol', 'cetirizine'],
        severity: 'minor',
        outcome: 'green',
        label: 'No interaction identified in this demonstration scenario.',
        evidence: 'Illustrative demonstration finding: baseline dosage parameters show no pharmacokinetic conflict between paracetamol and cetirizine in this demonstration scenario.',
        explanation: 'No interaction identified in this demonstration scenario. Increase units/dose (to 2+) or doses per day to observe how the illustrative dose warning triggers dynamically.',
      },
    ],
  },
];

export function getDemonstrationScenario(id: string): DemonstrationScenario | undefined {
  return demonstrationScenarios.find((scenario) => scenario.id === id);
}

export function checkDoseWarning(
  scenario: DemonstrationScenario,
  quantities: Record<string, number> = {},
  directions: Record<string, MedicationDirection> = {},
): DoseWarningState | null {
  if (!scenario.doseRule) return null;
  const rule = scenario.doseRule;
  const medicine = getMedicine(rule.medicineId);
  const currentQuantity = quantities[rule.medicineId] ?? 1;
  const currentDirection = directions[rule.medicineId] ?? { tabletsPerDose: currentQuantity, dosesPerDay: 1, beforeFood: false, afterFood: false };
  const currentDosesPerDay = currentDirection.dosesPerDay;

  const isTriggered = currentQuantity > rule.thresholdUnitsPerDose || currentDosesPerDay > rule.thresholdDosesPerDay;

  return {
    isTriggered,
    medicineName: medicine.genericName,
    initialDoseText: `1 unit/dose, 1 time/day (total 1 unit/day)`,
    currentDoseText: `${currentQuantity} unit${currentQuantity > 1 ? 's' : ''}/dose, ${currentDosesPerDay} time${currentDosesPerDay > 1 ? 's' : ''}/day (total ${currentQuantity * currentDosesPerDay} units/day)`,
    warningLabel: rule.warningLabel,
    explanation: rule.warningExplanation,
  };
}

export function evaluateDemonstrationScenario(
  scenarioId: string,
  selectedMedicines: Medicine[],
  quantities: Record<string, number> = {},
  directions: Record<string, MedicationDirection> = {},
): { findings: Interaction[]; doseWarning: DoseWarningState | null; scenario: DemonstrationScenario } {
  const scenario = getDemonstrationScenario(scenarioId);
  if (!scenario) {
    throw new Error(`Demonstration scenario "${scenarioId}" not found.`);
  }

  const doseWarning = checkDoseWarning(scenario, quantities, directions);
  const findings: Interaction[] = [];

  for (let i = 0; i < selectedMedicines.length; i += 1) {
    for (let j = i + 1; j < selectedMedicines.length; j += 1) {
      const left = selectedMedicines[i];
      const right = selectedMedicines[j];
      const template = scenario.findingTemplates.find(
        (t) => (t.pair[0] === left.id && t.pair[1] === right.id) || (t.pair[0] === right.id && t.pair[1] === left.id),
      );

      if (template) {
        findings.push({
          id: `demo-${left.id}-${right.id}`,
          left,
          right,
          severity: template.severity,
          status: 'demonstration',
          evidence: template.evidence,
          explanation: template.explanation,
          provenance: demoProvenance,
        });
      } else {
        // Fallback for medicines added beyond the scenario template
        findings.push({
          id: `demo-${left.id}-${right.id}`,
          left,
          right,
          severity: 'minor',
          status: 'demonstration',
          evidence: `Illustrative demonstration finding: no custom scenario template defined for ${left.genericName} × ${right.genericName}.`,
          explanation: 'Demonstration scenario finding: illustrative outcome only.',
          provenance: demoProvenance,
        });
      }
    }
  }

  return { findings, doseWarning, scenario };
}

