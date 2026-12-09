const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compare } = require('../v2/skills/analytics-reporting/scripts/compare-rates.cjs');

test('weights by eligible volume and uses percentage points', () => {
  const r = compare({ baseline: [[1, 1], [9, 99]], current: [[3, 20]] });
  assert.deepEqual(r.baseline, { matched: 10, eligible: 100, percent: 10 });
  assert.equal(r.current.percent, 15);
  assert.equal(r.changePoints, 5);
});

test('unknown denominators, empty windows and zero eligible calls have no rate', () => {
  for (const current of [[], [[0, 0]], [[null, 10]], [[0, null]], [[0, 5], [null, 3]]]) {
    const r = compare({ baseline: [[0, 10]], current });
    assert.equal(r.baseline.percent, 0);
    assert.equal(r.current.percent, null);
    assert.equal(r.changePoints, null);
  }
});

test('rejects counts that could mislead the reader', () => {
  for (const row of [[6, 5], [1, -1], ['2', 5], [1.4, 5], [true, 1], [2]]) {
    assert.throws(() => compare({ baseline: [], current: [row] }));
  }
  assert.throws(() => compare({ baseline: [], current: [[1, Number.MAX_SAFE_INTEGER], [1, 10]] }));
});
