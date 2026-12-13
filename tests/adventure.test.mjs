import test from 'node:test';
import assert from 'node:assert/strict';
import { directions, gemScore, nycWeek } from '../lib/adventure.ts';
import { groupPreferences } from '../lib/quest-validation.ts';

test('routes keep all stops in order and encode venue punctuation', () => {
  const query = new URL(directions(['A & B', 'C', 'D'], 'Queens')).searchParams;
  assert.equal(query.get('origin'), 'A & B, Queens, NY');
  assert.equal(query.get('waypoints'), 'C, Queens, NY');
  assert.equal(query.get('destination'), 'D, Queens, NY');
  assert.equal(directions(['A', ' '], 'Queens'), null);
});

test('weekly challenges roll over on Monday in NYC', () => {
  for (const time of ['2026-07-06T04:00Z', '2026-12-14T05:00Z']) {
    assert.equal(nycWeek(new Date(time)), nycWeek(new Date(Date.parse(time)-1)) + 1);
  }
});

test('gem score rewards positive votes with limited exposure', () => {
  assert.equal(gemScore(0, 0), 0);
  assert.ok(gemScore(3, 0) > gemScore(30, 0));
  assert.ok(gemScore(3, 0) > gemScore(3, 2));
});

test('companions need a matching valid budget and interest', () => {
  const form = new FormData();
  form.append('interest', 'museums');
  assert.throws(() => groupPreferences(form));
  form.append('limit', 'Free');
  assert.deepEqual(groupPreferences(form), [{ interest: 'museums', limit: 'Free' }]);
  form.set('limit','forged');
  assert.throws(() => groupPreferences(form));
});
