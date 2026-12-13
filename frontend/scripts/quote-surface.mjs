import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

const name = '@move-estimate-lab/quote-domain';
const manifest = (dir) => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));

// The local file dependency is a symlink to the server project in development.
// TypeScript can resolve relative paths that bypass package.json#exports entirely.
export function quoteSurface(root) {
  if (!existsSync(path.join(root, 'package.json'))) return;
  const dependency = manifest(root).dependencies?.[name];
  if (!dependency?.startsWith('file:')) return;
  const folder = path.resolve(root, dependency.slice(5));
  const folders = [folder, realpathSync(folder)];
  const entries = new Set(Object.keys(manifest(folder).exports).map((key) => name + key.slice(1)));
  function isPrivate(specifier, source, resolved) {
    const request = specifier.split(/[?#]/, 1)[0];
    if (request === name || request.startsWith(name + '/')) return !entries.has(specifier);
    const candidate =
      resolved ||
      (request.startsWith('.') || path.isAbsolute(request)
        ? path.resolve(path.dirname(source), request)
        : undefined);
    if (!candidate) return false;
    return (
      folders.some((dir) => candidate === dir || candidate.startsWith(dir + path.sep)) ||
      candidate
        .split(path.sep)
        .join('/')
        .includes('/node_modules/' + name + '/')
    );
  }
  return { isPrivate };
}
