import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { LIST_MARKERS, applyLists, renderLists } from '../scripts/readme-lists.ts';
import { CONSTRUCTS } from '../src/route.ts';

const README = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

const occurrences = (text: string, needle: string): number => text.split(needle).length - 1;

test('the generated block is in README exactly once', () => {
  assert.equal(occurrences(README, LIST_MARKERS.begin), 1);
  assert.equal(occurrences(README, LIST_MARKERS.end), 1);
});

test('the lists in README are the ones src/route.ts produces', () => {
  assert.equal(applyLists(README), README);
});

test('every construct is named in the generated lists', () => {
  const lists = renderLists();

  for (const construct of CONSTRUCTS) {
    assert.ok(lists.includes(`- \`${construct}\``), `${construct} is missing from the lists`);
  }
});

test('the README states the non-goals, the adapter gap and the privacy terms', () => {
  for (const heading of [
    '### Non-goals',
    '## PDF and HTML',
    '## Privacy',
    '## Related work',
  ]) {
    assert.ok(README.includes(heading), `${heading} is missing from README`);
  }
});
