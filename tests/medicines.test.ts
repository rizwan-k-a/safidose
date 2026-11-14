import assert from 'node:assert/strict';
import test from 'node:test';
import { analysePairs, medicines, searchMedicines } from '../src/data/medicines.ts';
import { findDuplicateIngredients } from '../src/data/duplicateIngredients.ts';

test('demo medicine data contains honest, structurally valid records', () => {
    assert.ok(medicines.length >= 50);
    for (const item of medicines) {
      assert.ok(item.displayName);
      assert.ok(item.genericName);
      assert.ok(item.ingredients.length > 0);
      assert.equal(item.provenance.verificationStatus, 'demo');
      assert.equal(item.rxNormId, null);
      assert.equal(item.umlsId, null);
    }
});

test('local search finds records by brand and ingredient', () => {
  assert.equal(searchMedicines('Coumadin')[0].id, 'warfarin');
  assert.equal(searchMedicines('acetylsalicylic')[0].id, 'aspirin');
});

for (const [medicineCount, pairCount] of [[2, 1], [3, 3], [4, 6], [5, 10], [6, 15]]) {
  test(`${medicineCount} medicines produce ${pairCount} unique pairs`, () => {
    const findings = analysePairs(medicines.slice(0, medicineCount));
    assert.equal(findings.length, pairCount);
    assert.equal(new Set(findings.map((finding) => finding.id)).size, pairCount);
  });
}

test('local examples are demonstrations and uncovered pairs are incomplete', () => {
  const findings = analysePairs([medicines[0], medicines[1], medicines[3]]);
  assert.equal(findings.find((finding) => finding.id === 'warfarin-aspirin')?.status, 'demonstration');
  assert.equal(findings.find((finding) => finding.id === 'warfarin-metformin')?.status, 'incomplete');
});

test('duplicate ingredients are surfaced without duplicating pair findings', () => {
  const duplicates = findDuplicateIngredients([
    medicines.find((item) => item.id === 'amoxicillin')!,
    medicines.find((item) => item.id === 'clavulanate-amoxicillin')!,
  ]);
  assert.equal(duplicates.length, 1);
  assert.equal(duplicates[0].ingredient, 'amoxicillin');
});
