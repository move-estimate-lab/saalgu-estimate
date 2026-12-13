import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import {
  aggregateFeatures,
  roleViolations,
  readSourceGraph,
  cyclicGroups,
  upwardImports,
} from '../scripts/source-dependencies.mjs';

let root: string;
let graph: ReturnType<typeof readSourceGraph>;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'estimate-layers-'));
  const fixture = {
    'package.json': JSON.stringify({ dependencies: { '@move-estimate-lab/quote-domain': 'file:./server' } }),
    'server/package.json': JSON.stringify({ exports: { '.': './index.js', './public': './public.js' } }),
    'server/quote/private.js': 'export const tariff = 7;',
    'server/quote/types.ts': 'export type Row = string;',
    'src/app/imports.ts': [
      "import '@move-estimate-lab/quote-domain/public';",
      "import '@move-estimate-lab/quote-domain/quote/private';",
      "import type {Row} from '../../server/quote/types';",
      "export const load = () => import('../../server/quote/private.js');",
    ].join('\n'),
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        allowJs: true,
        jsx: 'react-jsx',
        paths: { '@app/*': ['./src/app/*'] },
      },
    }),
    'src/app/commands.ts': 'export type Input = string; export const dispatch = () => {};',
    'src/features/direct/index.ts': "export { dispatch } from '@app/commands';",
    'src/features/lazy.ts': "export const run = () => import('@app/commands');",
    'src/features/type-only.ts':
      "import { Input } from '@app/commands'; export const echo = (text:Input) => text;",
    'src/entities/good.ts': "import '../shared/view.jsx';",
    'src/entities/bad.ts': "import '../features/type-only';",
    'src/shared/domain-leak.ts': "import '../entities/good';",
    'src/bridge.ts': "export { dispatch } from './app/commands';",
    'src/features/forward.ts': "export { dispatch } from '../bridge';",
    'src/shared/up.ts': "import '../features/direct'; import '@app/commands';",
    'src/features/reuse.ts': "import '../shared/view.jsx'; import './type-only';",
    'src/shared/view.tsx': "export const view = 'screen';",
    'src/features/cycle/a.js': "import './b'; import './c';",
    'src/features/cycle/b.js': "import './a';",
    'src/features/cycle/c.ts': "export * from './b';",
    'src/entities/example/contracts/command.ts': 'export interface Command { value: string };',
    'src/entities/example/api/read.ts':
      "import type { Command } from '../contracts/command'; import './transport'; export function send(c: Command) { return c.value; }",
    'src/entities/example/api/transport.ts': 'export {};',
    'src/features/first/ui/Read.tsx': "import '../../../entities/example/api/read';",
    'src/features/first/services/read.ts': "export const open = () => import('../ui/Read');",
    'src/features/first/query/read.ts': "import '../../../entities/example/api/read';",
    'src/entities/example/query/read.ts': "import '../api/read';",
    'src/shared/api/request.ts': "export function transport() { return fetch('/demo'); }",
    'src/features/first/hooks/network.ts':
      "import {transport} from '../../../shared/api/request'; export { transport };",
    'src/features/first/hooks/direct.ts': "export const run = () => window.fetch('/demo');",
    'src/features/first/hooks/fetcher.ts': 'const p = {fetch: () => 1}; export const run=()=>p.fetch();',
    'src/features/first/services/display.ts': "import '../adapter/fields';",
    'src/features/first/adapter/fields.ts': 'export type Raw = { id: number };',
    'src/features/second/ui/Types.tsx':
      "import type {Raw} from '../../first/adapter/fields'; export type View = Raw;",
    'src/features/third/ui/Types.tsx': "export type View = import('../../first/adapter/fields').Raw;",
    'src/features/self.ts': "import './self';",
    'src/features/pricing/services/summary.ts': "export { count } from '../../inventory/model/count';",
    'src/features/pricing/query/preview.ts': 'export const preview = () => 0;',
    'src/features/inventory/model/count.ts': 'export const count = () => 1;',
    'src/features/inventory/hooks/total.ts': "export { preview } from '../../pricing/query/preview';",
    'src/features/deferred.ts': "export const get = () => import('./return');",
    'src/features/return.ts': "export { get } from './deferred';",
  };
  for (const [file, content] of Object.entries(fixture)) {
    const location = join(root, file);
    mkdirSync(dirname(location), { recursive: true });
    writeFileSync(location, content);
  }
  graph = readSourceGraph(root);
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

test('resolves barrel and extension substitution, ignores erased types, and permits one-way reuse', () => {
  expect([...graph.edges.get('src/features/reuse.ts')!].sort()).toEqual([
    'src/features/type-only.ts',
    'src/shared/view.tsx',
  ]);
  expect([...graph.edges.get('src/features/type-only.ts')!]).toEqual([]);
});

test('reports upward dependencies, including lazy imports and unclassified forwarding modules', () => {
  expect(upwardImports(graph)).toEqual([
    'src/entities/bad.ts → src/features/type-only.ts',
    'src/features/direct/index.ts → src/app/commands.ts',
    'src/features/forward.ts → src/bridge.ts → src/app/commands.ts',
    'src/features/lazy.ts → src/app/commands.ts',
    'src/shared/domain-leak.ts → src/entities/good.ts',
    'src/shared/up.ts → src/app/commands.ts',
    'src/shared/up.ts → src/features/direct/index.ts',
  ]);
});

test('reports strongly connected groups including self imports, without misclassifying a deferred edge', () => {
  expect(cyclicGroups(graph.edges)).toEqual([
    ['src/features/cycle/a.js', 'src/features/cycle/b.js', 'src/features/cycle/c.ts'],
    ['src/features/self.ts'],
  ]);
});

test('two features may reuse independent leaves in opposite directions without a file-level cycle', () => {
  const { features, crossImports } = aggregateFeatures(graph.edges);
  expect(cyclicGroups(features)).toEqual([['inventory', 'pricing']]);
  expect(crossImports).toBe(2);
  expect(
    cyclicGroups(graph.edges)
      .flat()
      .some((file) => file.startsWith('src/features/inventory/') || file.startsWith('src/features/pricing/')),
  ).toBe(false);
});

test('guards direct and deferred role crossings and permits the owning query to use its API', () => {
  expect(roleViolations(graph)).toEqual([
    'src/app/imports.ts → ../../server/quote/private.js',
    'src/app/imports.ts → ../../server/quote/types',
    'src/app/imports.ts → @move-estimate-lab/quote-domain/quote/private',
    'src/features/first/hooks/direct.ts → direct network request',
    'src/features/first/hooks/network.ts → src/shared/api/request.ts',
    'src/features/first/query/read.ts → src/entities/example/api/read.ts',
    'src/features/first/services/display.ts → src/features/first/adapter/fields.ts',
    'src/features/first/services/read.ts → src/features/first/ui/Read.tsx',
    'src/features/first/ui/Read.tsx → src/entities/example/api/read.ts',
    'src/features/inventory/hooks/total.ts → src/features/pricing/query/preview.ts',
    'src/features/pricing/services/summary.ts → src/features/inventory/model/count.ts',
    'src/features/second/ui/Types.tsx → src/features/first/adapter/fields.ts',
    'src/features/third/ui/Types.tsx → src/features/first/adapter/fields.ts',
    'src/features/type-only.ts → src/app/commands.ts',
  ]);
});
