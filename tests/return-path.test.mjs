import test from 'node:test';
import assert from 'node:assert/strict';
import { returnPath, continueTo } from '../lib/return-path.ts';

const plan = '00000000-0000-4000-8000-000000000004';
test('login and profile links preserve itinerary, remix and vote targets', () => {
  for (const target of ['/profile','/profile/edit','/friends','/quests/memories','/quests/passport',`/quests/${plan}`,`/quests?remix=${plan}#create`,`/quests#vote-${plan}`]) {
    for (const page of ['/login','/profile/edit']) {
      const link = new URL(continueTo(page,target), 'https://example.org');
      assert.equal(link.searchParams.get('next'),target);
      assert.equal(returnPath(target),target);
    }
  }
});
test('unknown destinations fall back to the generator', () => {
  for (const target of [null, [], '/login','/quests?remix=invalid#create', '//example.org','https://example.org/quests', '/friends?next=/profile']) {
    assert.equal(returnPath(target),'/quests#create');
  }
});
