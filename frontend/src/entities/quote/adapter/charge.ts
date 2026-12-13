import { names } from '@move-estimate-lab/quote-domain';
import type { Charge } from '../contracts/preview';

// Old saved estimates predate charge identifiers. Only those records
// need the original Korean summary or place prefix to identify a line.
const legacy: Record<string, string> = {
  '큰 짐': 'handling',
  '운반 인력': 'labor',
  보관료: 'storage',
  '일정 할증': 'schedule',
};

export function chargeKind(line: Charge) {
  return line.kind ?? legacy[line.summary];
}

export function chargeStop(line: Charge) {
  if (line.kind) return line.kind === 'carry' ? line.stop : undefined;
  const index = names.findIndex((name: string) => line.label.startsWith(name + ' '));
  return index === -1 ? undefined : index;
}
