import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestedStamps, collectStamps } from '../lib/stamps.ts';

test('suggestions match the borough and keep longer names intact', () => {
  assert.deepEqual(suggestedStamps('Manhattan', 'East Harlem to Brooklyn Heights'), ['East Harlem']);
  assert.deepEqual(suggestedStamps('Brooklyn', 'Brooklyn Heights to dumbo and back to DUMBO'), ['Brooklyn Heights', 'DUMBO']);
  assert.deepEqual(suggestedStamps('Queens', 'Meet at a café'), []);
  assert.deepEqual(suggestedStamps('Staten Island', 'St. George'), ['St. George']);
  assert.deepEqual(suggestedStamps('The Bronx', 'Explore City Island'), ['City Island']);
});

test('stamps count visits without losing the latest completed plan', () => {
  const latest = { id: 'a', borough: 'Brooklyn', stamp: 'Brooklyn Heights' };
  const other = { id: 'c', borough: 'Queens', stamp: 'Custom neighborhood' };
  assert.deepEqual(collectStamps([latest, { ...latest, id: 'b', stamp: ' brooklyn  heights ' },
    other, { ...other, stamp: '' }]), [{ ...latest, count: 2 }, { ...other, count: 1 }]);
});
