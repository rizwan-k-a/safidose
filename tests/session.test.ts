import assert from 'node:assert/strict';
import test from 'node:test';
import { readWorkflow, writeWorkflow } from '../src/state/session.ts';

function installStorage() {
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      value: {
        clear: () => storage.clear(),
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    });
}

test('workflow state round-trips patient and medicine IDs', () => {
  installStorage();
  writeWorkflow({ patient: { name: 'Asha', age: '58', notes: 'Synthetic' }, medicineIds: ['warfarin', 'aspirin'] });
  assert.deepEqual(readWorkflow(), {
    version: 1,
    patient: { name: 'Asha', age: '58', notes: 'Synthetic' },
    medicineIds: ['warfarin', 'aspirin'],
  });
});

test('workflow state preserves valid tablet quantities and filters invalid values', () => {
  installStorage();
  writeWorkflow({
    patient: null,
    medicineIds: ['warfarin', 'aspirin'],
    quantities: { warfarin: 2, aspirin: 99, ibuprofen: 0, metformin: 100 },
  });
  assert.deepEqual(readWorkflow(), {
    version: 1,
    patient: null,
    medicineIds: ['warfarin', 'aspirin'],
    quantities: { warfarin: 2, aspirin: 99 },
  });
});

test('malformed storage returns a safe empty state', () => {
  installStorage();
  sessionStorage.setItem('safidose-workflow', '{not-json');
  assert.deepEqual(readWorkflow(), { patient: null, medicineIds: [] });
});

test('storage filters invalid medicine IDs and patient data', () => {
  installStorage();
  sessionStorage.setItem('safidose-workflow', JSON.stringify({ patient: 'invalid', medicineIds: ['warfarin', 4, null] }));
  assert.deepEqual(readWorkflow(), { version: 1, patient: null, medicineIds: ['warfarin'] });
});

test('outdated storage versions are ignored', () => {
  installStorage();
  sessionStorage.setItem('safidose-workflow', JSON.stringify({ version: 99, medicineIds: ['warfarin'] }));
  assert.deepEqual(readWorkflow(), { patient: null, medicineIds: [] });
});
