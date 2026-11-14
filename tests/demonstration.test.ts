import assert from 'node:assert/strict';
import test from 'node:test';
import {
  demonstrationScenarios,
  evaluateDemonstrationScenario,
  getDemonstrationScenario,
} from '../src/data/demonstrationScenarios.ts';
import { medicines } from '../src/data/medicines.ts';

test('all seven demonstration scenarios and dose demo are defined', () => {
  assert.equal(demonstrationScenarios.length, 8);
  const green = demonstrationScenarios.filter((s) => s.category === 'Lower-concern demonstration');
  const orange = demonstrationScenarios.filter((s) => s.category === 'Caution demonstration');
  const red = demonstrationScenarios.filter((s) => s.category === 'High-risk demonstration');
  const dose = demonstrationScenarios.filter((s) => s.category === 'Dose demonstration');

  assert.equal(green.length, 2, 'Should have exactly 2 Lower-concern demonstration scenarios');
  assert.equal(orange.length, 2, 'Should have exactly 2 Caution demonstration scenarios');
  assert.equal(red.length, 3, 'Should have exactly 3 High-risk demonstration scenarios');
  assert.equal(dose.length, 1, 'Should have 1 Dose demonstration scenario');
});

test('lower-concern demonstration scenarios output green visual outcome with required label', () => {
  for (const id of ['demo-green-1', 'demo-green-2']) {
    const scenario = getDemonstrationScenario(id)!;
    assert.ok(scenario);
    assert.equal(scenario.outcome, 'green');
    assert.equal(scenario.badgeLabel, 'No interaction identified in this demonstration scenario.');

    const selectedMeds = scenario.medicineIds.map((medId) => medicines.find((m) => m.id === medId)!);
    const { findings } = evaluateDemonstrationScenario(id, selectedMeds, {}, scenario.initialDirections);

    assert.equal(findings.length, 1);
    assert.equal(findings[0].status, 'demonstration');
    assert.equal(findings[0].severity, 'minor');
    assert.ok(findings[0].explanation.includes('No interaction identified in this demonstration scenario.'));
    assert.equal(findings[0].provenance.verificationStatus, 'demo');
  }
});

test('caution demonstration scenarios output orange visual outcome with required label', () => {
  for (const id of ['demo-orange-1', 'demo-orange-2']) {
    const scenario = getDemonstrationScenario(id)!;
    assert.ok(scenario);
    assert.equal(scenario.outcome, 'orange');
    assert.equal(scenario.badgeLabel, 'Caution – illustrative demonstration scenario.');

    const selectedMeds = scenario.medicineIds.map((medId) => medicines.find((m) => m.id === medId)!);
    const { findings } = evaluateDemonstrationScenario(id, selectedMeds, {}, scenario.initialDirections);

    assert.equal(findings.length, 1);
    assert.equal(findings[0].status, 'demonstration');
    assert.equal(findings[0].severity, 'moderate');
    assert.ok(findings[0].explanation.includes('Caution – illustrative demonstration scenario.'));
    assert.equal(findings[0].provenance.verificationStatus, 'demo');
  }
});

test('high-risk demonstration scenarios output red visual outcome with required label', () => {
  for (const id of ['demo-red-1', 'demo-red-2', 'demo-red-3']) {
    const scenario = getDemonstrationScenario(id)!;
    assert.ok(scenario);
    assert.equal(scenario.outcome, 'red');
    assert.equal(scenario.badgeLabel, 'High-risk warning – illustrative demonstration scenario.');

    const selectedMeds = scenario.medicineIds.map((medId) => medicines.find((m) => m.id === medId)!);
    const { findings } = evaluateDemonstrationScenario(id, selectedMeds, {}, scenario.initialDirections);

    assert.equal(findings.length, 1);
    assert.equal(findings[0].status, 'demonstration');
    assert.equal(findings[0].severity, 'major');
    assert.ok(findings[0].explanation.includes('High-risk warning – illustrative demonstration scenario.'));
    assert.equal(findings[0].provenance.verificationStatus, 'demo');
  }
});

test('controlled dose increase demonstration responds with visible warning when dosage increased', () => {
  const scenario = getDemonstrationScenario('demo-dose-increase')!;
  assert.ok(scenario);
  const selectedMeds = scenario.medicineIds.map((medId) => medicines.find((m) => m.id === medId)!);

  // 1. Initial demonstration dosage: 1 unit / dose, 1 time/day
  const initialQuantities = { paracetamol: 1, cetirizine: 1 };
  const initialDirections = {
    paracetamol: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
    cetirizine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
  };

  const baselineResult = evaluateDemonstrationScenario('demo-dose-increase', selectedMeds, initialQuantities, initialDirections);
  assert.equal(baselineResult.doseWarning?.isTriggered, false);

  // 2. User increases dosage to 2 units / dose
  const escalatedQuantities = { paracetamol: 2, cetirizine: 1 };
  const escalatedDirections = {
    paracetamol: { tabletsPerDose: 2, dosesPerDay: 1, beforeFood: false, afterFood: false },
    cetirizine: { tabletsPerDose: 1, dosesPerDay: 1, beforeFood: false, afterFood: false },
  };

  const escalatedResult = evaluateDemonstrationScenario('demo-dose-increase', selectedMeds, escalatedQuantities, escalatedDirections);
  assert.ok(escalatedResult.doseWarning);
  assert.equal(escalatedResult.doseWarning.isTriggered, true);
  assert.equal(
    escalatedResult.doseWarning.warningLabel,
    'Illustrative dose warning – not a clinically validated threshold.',
  );
  assert.ok(escalatedResult.doseWarning.explanation.includes('Demonstration rule triggered'));

  // 3. User reverts dosage back to 1 unit / dose
  const revertedResult = evaluateDemonstrationScenario('demo-dose-increase', selectedMeds, initialQuantities, initialDirections);
  assert.equal(revertedResult.doseWarning?.isTriggered, false);
});

