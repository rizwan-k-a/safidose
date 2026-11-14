import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNetworkGraphData,
  computeNetworkStats,
  NETWORK_MEDICINE_IDS,
} from '../src/data/networkGraphData.ts';

test('network graph has exactly 7 medicines and 21 calculated unique pairs', () => {
  const data = buildNetworkGraphData();
  const n = data.medicines.length;

  assert.equal(n, 7, 'Must have exactly 7 medicines');
  assert.equal(NETWORK_MEDICINE_IDS.length, 7);

  // Formula N * (N - 1) / 2
  const expectedPairs = (n * (n - 1)) / 2;
  assert.equal(expectedPairs, 21, 'Must have 21 unique pairs for 7 medicines');
  assert.equal(data.edges.length, 21, 'Must build exactly 21 edges');

  // Verify uniqueness of edges
  const edgeKeys = new Set(data.edges.map((e) => [e.source, e.target].sort().join(':')));
  assert.equal(edgeKeys.size, 21, 'Every edge must be unique');
});

test('network graph baseline outcomes match demonstration specification', () => {
  const data = buildNetworkGraphData(false);
  const stats = computeNetworkStats(data.medicines, data.edges);

  assert.equal(stats.medicinesCount, 7);
  assert.equal(stats.possiblePairs, 21);
  assert.equal(stats.greenOutcomes, 2, 'Must have exactly 2 Green illustrative outcomes');
  assert.equal(stats.orangeOutcomes, 2, 'Must have exactly 2 Orange illustrative outcomes');
  assert.equal(stats.redOutcomes, 3, 'Must have exactly 3 Red illustrative outcomes');
  assert.equal(stats.otherPairs, 14, 'Must have exactly 14 other / unclassified pairs');
  assert.equal(stats.greenOutcomes + stats.orangeOutcomes + stats.redOutcomes + stats.otherPairs, 21);
});

test('network graph dosage change updates illustrative outcomes and warning state', () => {
  const baseline = buildNetworkGraphData(false);
  const baselineParaCeti = baseline.edges.find(
    (e) => (e.source === 'paracetamol' && e.target === 'cetirizine') || (e.source === 'cetirizine' && e.target === 'paracetamol'),
  );
  assert.equal(baselineParaCeti?.category, 'green');

  const escalated = buildNetworkGraphData(true);
  const escalatedParaCeti = escalated.edges.find(
    (e) => (e.source === 'paracetamol' && e.target === 'cetirizine') || (e.source === 'cetirizine' && e.target === 'paracetamol'),
  );
  assert.equal(escalatedParaCeti?.category, 'orange');
  assert.ok(escalatedParaCeti?.explanation.includes('Illustrative dose warning active'));
});

