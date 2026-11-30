import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { route } from '../src/route.ts';
import type { Construct } from '../src/route.ts';

export const LIST_MARKERS = {
  begin: '<!-- begin generated lists -->',
  end: '<!-- end generated lists -->',
} as const;

const NOTE =
  '<!-- Generated from CONSTRUCTS and route in src/route.ts by scripts/readme-lists.ts. -->';

const README = new URL('../README.md', import.meta.url);

const listsOf = (): Array<[string, readonly Construct[]]> => {
  const styled = route([], { styled: true, unknownRuns: 0 });
  const plain = route([], { styled: false, unknownRuns: 0 });

  if (styled.kind !== 'no-findings' || plain.kind !== 'no-findings') {
    throw new Error('route no longer answers an empty inspection with no-findings');
  }

  return [
    ['Checked, when the input carries styles:', styled.checked],
    ['Never checked, on any input:', styled.notChecked],
    [
      'Not checked when the input carries no styles, such as text extracted from a PDF:',
      plain.notChecked.filter((construct) => !styled.notChecked.includes(construct)),
    ],
  ];
};

export const renderLists = (): string => {
  const blocks = listsOf().map(
    ([heading, constructs]) =>
      `${heading}\n\n${constructs.map((construct) => `- \`${construct}\``).join('\n')}`,
  );

  return [LIST_MARKERS.begin, NOTE, '', blocks.join('\n\n'), LIST_MARKERS.end].join('\n');
};

export const applyLists = (readme: string): string => {
  const start = readme.indexOf(LIST_MARKERS.begin);
  const end = readme.indexOf(LIST_MARKERS.end);

  if (start < 0 || end < start) {
    throw new Error('README.md carries no generated list block');
  }

  return readme.slice(0, start) + renderLists() + readme.slice(end + LIST_MARKERS.end.length);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = readFileSync(README, 'utf8');
  const next = applyLists(current);

  if (process.argv.includes('--check')) {
    if (next !== current) {
      process.stderr.write('README.md is out of date; run node scripts/readme-lists.ts\n');
      process.exitCode = 1;
    }
  } else if (next !== current) {
    writeFileSync(README, next);
  }
}
