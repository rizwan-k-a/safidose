import type { MedicationDirection, Patient } from '../types.ts';

const STORAGE_KEY = 'safidose-workflow';

export type WorkflowState = {
  version?: 1;
  patient: Patient | null;
  medicineIds: string[];
  quantities?: Record<string, number>;
  directions?: Record<string, MedicationDirection>;
  demoScenarioId?: string | null;
};

function isPatient(value: unknown): value is Patient {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return ['name', 'age', 'notes'].every((key) => typeof candidate[key] === 'string')
    && (candidate.sex === undefined || typeof candidate.sex === 'string')
    && (candidate.allergies === undefined || typeof candidate.allergies === 'string');
}

export function readWorkflow(): WorkflowState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { patient: null, medicineIds: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { patient: null, medicineIds: [] };
    const candidate = parsed as Record<string, unknown>;
    if (candidate.version !== undefined && candidate.version !== 1) return { patient: null, medicineIds: [] };
    const quantities = candidate.quantities;
    const validQuantities = quantities && typeof quantities === 'object'
      ? Object.fromEntries(
        Object.entries(quantities)
          .filter((entry): entry is [string, unknown] => typeof entry[0] === 'string' && typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] >= 1 && entry[1] <= 99)
          .map(([id, quantity]) => [id, quantity as number]),
      )
      : undefined;
    const directions = candidate.directions;
    const validDirections = directions && typeof directions === 'object'
      ? Object.fromEntries(
        Object.entries(directions)
          .filter((entry): entry is [string, unknown] => {
            if (!entry[1] || typeof entry[1] !== 'object') return false;
            const direction = entry[1] as Record<string, unknown>;
            const tabletsPerDose = direction.tabletsPerDose;
            const dosesPerDay = direction.dosesPerDay;
            return typeof tabletsPerDose === 'number' && typeof dosesPerDay === 'number'
              && Number.isInteger(tabletsPerDose) && Number.isInteger(dosesPerDay)
              && tabletsPerDose >= 1 && tabletsPerDose <= 99
              && dosesPerDay >= 1 && dosesPerDay <= 6
              && typeof direction.beforeFood === 'boolean' && typeof direction.afterFood === 'boolean';
          })
          .map(([id, direction]) => [id, direction as MedicationDirection]),
      )
      : undefined;
    return {
      version: 1,
      patient: isPatient(candidate.patient) ? candidate.patient : null,
      medicineIds: Array.isArray(candidate.medicineIds)
        ? candidate.medicineIds.filter((id): id is string => typeof id === 'string').slice(0, 50)
        : [],
      ...(validQuantities && Object.keys(validQuantities).length ? { quantities: validQuantities } : {}),
      ...(validDirections && Object.keys(validDirections).length ? { directions: validDirections } : {}),
      ...(typeof candidate.demoScenarioId === 'string' && candidate.demoScenarioId ? { demoScenarioId: candidate.demoScenarioId } : {}),
    };
  } catch {
    return { patient: null, medicineIds: [] };
  }
}

export function writeWorkflow(state: WorkflowState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: 1 }));
  } catch {
    // Session storage is optional; the current in-memory workflow remains usable.
  }
}

export function clearWorkflow() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Session storage is optional.
  }
}
