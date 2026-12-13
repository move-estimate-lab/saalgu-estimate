import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSourceGraph, aggregateFeatures, cyclicGroups, roleViolations, upwardImports } from '../scripts/source-dependencies.mjs';

const graph = readSourceGraph(process.cwd());
const files = [...graph.edges.keys()];
test('application, feature, entity and shared modules respect their enclosing layers', () => {
  expect(upwardImports(graph)).toEqual([]);
});

test('internal runtime modules have no static import cycles', () => {
  expect(cyclicGroups(graph.edges)).toEqual([]);
});

test('features remain one-way even when their individual files have no import cycle', () => {
  expect(cyclicGroups(aggregateFeatures(graph.edges).features)).toEqual([]);
});

test('model, API and query dependencies respect their roles and API ownership', () => {
  expect(roleViolations(graph)).toEqual([]);
});

test('feature UI leaves browser persistence and document-wide event binding to integration layers', () => {
  for (const file of files) {
    if (/^src\/(?:features|entities)\/[^/]+\/ui\//.test(file))
      expect(readFileSync(file, 'utf8'), file).not.toMatch(
        /(?:sessionStorage|localStorage)\s*\.|(?:window|document)\s*\.\s*addEventListener\s*\(/,
      );
  }
});
