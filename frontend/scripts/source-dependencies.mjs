import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { privateFeatureImport } from './feature-surface.mjs';
import { quoteSurface } from './quote-surface.mjs';

const sourceExtensions = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts'];
const isAsset = /\.(?:css|svg|png|jpe?g|webp|woff2?|json)(?:\?|$)|\?(?:raw|url)(?:&|$)/;
const normalized = (file) => file.split(path.sep).join('/');

// Inspect emitted JavaScript so both explicit type-only imports and unmarked
// imports used exclusively as types are excluded. Nothing is written to disk.
export function readSourceGraph(root) {
  const configFile = path.join(root, 'tsconfig.json');
  const config = ts.readConfigFile(configFile, ts.sys.readFile);
  if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const options = ts.parseJsonConfigFileContent(config.config, ts.sys, root).options;
  const sources = ts.sys
    .readDirectory(path.join(root, 'src'), sourceExtensions)
    .filter((file) => !/\.d\.[cm]?ts$/.test(file));
  const program = ts.createProgram(sources, {
    ...options,
    allowJs: true,
    noEmit: false,
    noEmitOnError: false,
    declaration: false,
    emitDeclarationOnly: false,
    incremental: false,
    composite: false,
    sourceMap: false,
    outDir: path.join(root, '.architecture-emit'),
  });
  const edges = new Map(sources.map((file) => [normalized(path.relative(root, file)), new Set()]));
  const deferred = new Map([...edges.keys()].map((file) => [file, new Set()]));
  const declared = new Map([...edges.keys()].map((file) => [file, new Set()]));
  const directIo = new Set();
  const server = quoteSurface(root);
  const privateImports = new Set();
  const cache = ts.createModuleResolutionCache(
    root,
    ts.sys.useCaseSensitiveFileNames ? (s) => s : (s) => s.toLowerCase(),
    options,
  );
  const unresolved = new Set();
  const seen = new Set();
  program.emit(undefined, (_name, text, _bom, _error, originals) => {
    const file = originals?.[0]?.fileName;
    if (!file) return;
    const source = normalized(path.relative(root, file));
    if (!edges.has(source)) return;
    seen.add(source);
    const js = ts.createSourceFile('module.js', text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    function add(specifier, outgoing) {
      if (server?.isPrivate(specifier, file)) privateImports.add(source + ' → ' + specifier);
      if (isAsset.test(specifier)) return;
      const request = specifier.startsWith('/src/') ? path.join(root, specifier.slice(1)) : specifier;
      const resolved = ts.resolveModuleName(request, file, options, ts.sys, cache).resolvedModule;
      if (!resolved) {
        if (specifier.startsWith('.') || specifier.startsWith('/src/')) unresolved.add(source + ' → ' + specifier);
        return;
      }
      if (server?.isPrivate(specifier, file, resolved.resolvedFileName))
        privateImports.add(source + ' → ' + specifier);
      const target = normalized(path.relative(root, resolved.resolvedFileName));
      if (edges.has(target)) outgoing.get(source).add(target);
    }
    function visit(node) {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const value = node.moduleSpecifier;
        if (value && ts.isStringLiteralLike(value)) add(value.text, edges);
      } else if (ts.isCallExpression(node) && node.arguments.length) {
        const lazy = node.expression.kind === ts.SyntaxKind.ImportKeyword;
        const requireCall = ts.isIdentifier(node.expression) && node.expression.text === 'require';
        const argument = node.arguments[0];
        if ((lazy || requireCall) && ts.isStringLiteralLike(argument)) add(argument.text, lazy ? deferred : edges);
      }
      ts.forEachChild(node, visit);
    }
    visit(js);
    // Type-only imports are not runtime cycles, but can still couple a peer to
    // another feature's private transport types. Inspect the source as well.
    function declaration(node) {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const value = node.moduleSpecifier;
        if (value && ts.isStringLiteralLike(value)) add(value.text, declared);
      } else if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteralLike(node.argument.literal)
      ) {
        add(node.argument.literal.text, declared);
      } else if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
        const callee = node.expression;
        const member =
          ts.isPropertyAccessExpression(callee) &&
          ts.isIdentifier(callee.expression) &&
          ['window', 'globalThis', 'self'].includes(callee.expression.text);
        const name = ts.isIdentifier(callee) ? callee.text : member ? callee.name.text : '';
        if (name === 'fetch' || name === 'XMLHttpRequest') directIo.add(source);
      }
      ts.forEachChild(node, declaration);
    }
    declaration(program.getSourceFile(file));
  });
  const notEmitted = [...edges.keys()].filter((file) => !seen.has(file));
  if (notEmitted.length) throw Error('Runtime graph could not inspect: ' + notEmitted.join(', '));
  if (unresolved.size) throw Error('Unresolved internal module: ' + [...unresolved].join('\n'));
  return { edges, deferred, declared, directIo, privateImports };
}

// Tarjan's algorithm reports each mutually dependent group once. Dynamic import
// still has to obey the layer contract, but does not force eager evaluation.
export function cyclicGroups(edges) {
  let next = 0;
  const indices = new Map();
  const low = new Map();
  const stack = [];
  const active = new Set();
  const groups = [];
  function visit(file) {
    indices.set(file, next);
    low.set(file, next++);
    stack.push(file);
    active.add(file);
    for (const target of edges.get(file)) {
      if (!indices.has(target)) {
        visit(target);
        low.set(file, Math.min(low.get(file), low.get(target)));
      } else if (active.has(target)) low.set(file, Math.min(low.get(file), indices.get(target)));
    }
    if (low.get(file) !== indices.get(file)) return;
    const group = [];
    let member;
    do {
      member = stack.pop();
      active.delete(member);
      group.push(member);
    } while (member !== file);
    if (group.length > 1 || edges.get(file).has(file)) groups.push(group.sort());
  }
  for (const file of edges.keys()) if (!indices.has(file)) visit(file);
  return groups.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
}

const layerOrder = new Map(['shared', 'entities', 'features', 'app'].map((name, index) => [name, index]));
const layerOf = (path) => layerOrder.get(path.split('/')[1]);

export function upwardImports({ edges, deferred }) {
  const violations = [];
  for (const file of edges.keys()) {
    const layer = layerOf(file);
    if (layer === undefined || file.startsWith('src/app/')) continue;
    const visited = new Set([file]);
    // Attribute a violation to its first owning layer. A forwarding module
    // introduced outside the declared layers must not hide the reverse edge.
    function inspect(current, chain) {
      const targets = new Set([...edges.get(current), ...deferred.get(current)]);
      for (const target of targets) {
        const targetLayer = layerOf(target);
        if (targetLayer !== undefined && targetLayer > layer) {
          violations.push([...chain, target].join(' → '));
        } else if (targetLayer === undefined && !visited.has(target)) {
          visited.add(target);
          inspect(target, [...chain, target]);
        }
      }
    }
    inspect(file, [file]);
  }
  return violations.sort();
}

// Check both the owning feature of each API and the complete runtime path of pure
// modules: importing UI or transport through a plain JS forwarding file still matters.
export function roleViolations({ edges, deferred, declared, directIo, privateImports }) {
  const violations = new Set(privateImports);
  for (const file of directIo || []) {
    if (!file.includes('/api/')) violations.add(file + ' → direct network request');
  }
  const targets = (file) => new Set([...edges.get(file), ...deferred.get(file)]);
  const ownsPureModel = /^src\/(?:features|entities)\/[^/]+\/(?:model|adapter|services)\//;
  const ownsApi = /^(src\/(?:features|entities)\/[^/]+)\/api\//;
  const view = /\/(?:ui|controller|hooks)\/|\.tsx$/;
  const checked = new Set();
  function inspectPure(file, chain) {
    if (checked.has(file)) return;
    checked.add(file);
    const route = [...chain, file];
    if (file.startsWith('src/app/') || /\/(?:api|query|storage)\//.test(file) || view.test(file)) {
      violations.add(route.join(' → '));
      return;
    }
    for (const target of targets(file)) inspectPure(target, route);
  }
  for (const file of edges.keys()) {
    if (ownsPureModel.test(file)) inspectPure(file, []);
    const imports = new Set([...targets(file), ...(declared?.get(file) || [])]);
    for (const target of imports) {
      const owner = target.match(ownsApi)?.[1];
      const invalidCaller = owner && !file.startsWith(owner + '/query/') && !file.startsWith(owner + '/api/');
      const apiOwner = file.match(ownsApi)?.[1];
      const typeOnly = !edges.get(file).has(target) && !deferred.get(file).has(target);
      const wireContract = typeOnly && apiOwner && target.startsWith(apiOwner + '/contracts/');
      const invalidTarget =
        apiOwner &&
        !wireContract &&
        !target.startsWith('src/shared/api/') &&
        path.posix.dirname(target) !== path.posix.dirname(file);
      const uiFetch = file.includes('/ui/') && /\/(?:storage|api|query)\//.test(target);
      const bypassQuery = target.startsWith('src/shared/api/') && !file.includes('/api/');
      const typeLeak = typeOnly && layerOf(target) > layerOf(file);
      const uiSession =
        /^src\/features\/[^/]+\/ui\//.test(file) &&
        /^src\/features\/(estimate\/model\/draft|navigation\/model\/(question-flow|history-state))\./.test(target);
      if (
        uiFetch ||
        uiSession ||
        (!typeOnly && file.includes('/services/') && target.includes('/adapter/')) ||
        privateFeatureImport(file, target) ||
        invalidCaller ||
        invalidTarget ||
        bypassQuery ||
        typeLeak ||
        (file.includes('/query/') && view.test(target))
      )
        violations.add(file + ' → ' + target);
    }
  }
  return [...violations].sort();
}

// A bidirectional feature dependency may not be a runtime file cycle. Check both:
// shared business rules must live below the cooperating pages, not in either page.
export function aggregateFeatures(edges) {
  const featureOf = (file) => /^src\/features\/([^/]+)\//.exec(file)?.[1];
  const features = new Map();
  let crossImports = 0;
  for (const [file, targets] of edges) {
    const feature = featureOf(file);
    if (!feature) continue;
    if (!features.has(feature)) features.set(feature, new Set());
    for (const target of targets) {
      const dependency = featureOf(target);
      if (!dependency || feature === dependency) continue;
      features.get(feature).add(dependency);
      crossImports++;
    }
  }
  return { features, crossImports };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const graph = readSourceGraph(process.cwd());
  const reverse = upwardImports(graph);
  const cycles = cyclicGroups(graph.edges);
  const roles = roleViolations(graph);
  const count = [...graph.edges.values()].reduce((sum, targets) => sum + targets.size, 0);
  console.log(
    `${graph.edges.size} source modules, ${count} static dependencies, ${reverse.length} upward imports, ${cycles.length} cyclic groups`,
  );
  console.log('Role boundary violations: ' + roles.length);
  for (const violation of roles) console.error(violation);
  for (const violation of reverse) console.error(violation);
  for (const cycle of cycles) console.error(`Mutually dependent modules (${cycle.length}):\n${cycle.join('\n')}`);
  const { features, crossImports } = aggregateFeatures(graph.edges);
  const pairs = [...features.values()].reduce((sum, targets) => sum + targets.size, 0);
  console.log(
    `Feature boundaries: ${features.size} features, ${pairs} directed pairs, ${crossImports} inter-feature static imports`,
  );
  const groups = cyclicGroups(features);
  console.log(
    'Mutually dependent directory groups: ' +
      (groups.map((group) => '[' + group.join(', ') + ']').join(' ') || 'none'),
  );
  if (reverse.length || cycles.length || roles.length || groups.length) process.exitCode = 1;
}
