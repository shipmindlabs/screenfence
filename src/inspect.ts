import { codePointFindings } from './codepoints.ts';
import { readDocx, styledPartRuns } from './docx/parts.ts';
import type { DocxCoverage } from './docx/parts.ts';
import type { InputKind } from './evidence.ts';
import { RULESET_V1, locate, separateLayers } from './layers.ts';
import type { Layer, Ruleset, SeparatedLayers } from './layers.ts';
import { phraseFindings, phraseScopes } from './phrases.ts';
import { coverageOf, route } from './route.ts';
import type { Coverage, Finding, Route } from './route.ts';
import type { StyledRun } from './runs.ts';
import { tagFindings } from './tags.ts';

export type Inspection<C extends Coverage = Coverage> = {
  kind: InputKind;
  runs: StyledRun[];
  layers: SeparatedLayers;
  findings: Finding[];
  coverage: C;
  route: Route;
};

const LAYER_ORDER = ['visible', 'hidden', 'unknown'] as const;

// The scans read every layer, not the visible one alone: a zero-width space inside hidden text is
// as much a finding as one on the page, and a tag payload is invisible wherever it sits.
const textFindings = (layer: Layer): Finding[] => {
  const where = (offset: number) => locate(layer, offset);
  return [...codePointFindings(layer.text, where), ...tagFindings(layer.text, where)];
};

const findingsOf = (layers: SeparatedLayers): Finding[] => [
  ...LAYER_ORDER.flatMap((name) => textFindings(layers[name])),
  ...phraseFindings(phraseScopes(layers)),
];

const inspectionOf = <C extends Coverage>(
  kind: InputKind,
  runs: readonly StyledRun[],
  coverage: C,
  ruleset: Ruleset,
): Inspection<C> => {
  const layers = separateLayers(runs, ruleset);
  const findings = findingsOf(layers);

  return { kind, runs: [...runs], layers, findings, coverage, route: route(findings, coverage) };
};

export const inspectRuns = (
  runs: readonly StyledRun[],
  ruleset: Ruleset = RULESET_V1,
): Inspection => inspectionOf('text', runs, coverageOf(runs, ruleset), ruleset);

export const inspectText = (
  text: string,
  part = 'extracted',
  ruleset: Ruleset = RULESET_V1,
): Inspection =>
  inspectRuns([{ id: 't1', text, source: { part, start: 0, end: text.length }, style: {} }], ruleset);

export const inspectDocx = async (
  bytes: Uint8Array,
  ruleset: Ruleset = RULESET_V1,
): Promise<Inspection<DocxCoverage>> => {
  const reading = await readDocx(bytes);
  const runs = styledPartRuns(reading.runs);
  const coverage: DocxCoverage = {
    ...coverageOf(runs, ruleset),
    notChecked: reading.coverage.notChecked,
  };

  return inspectionOf('docx', runs, coverage, ruleset);
};
