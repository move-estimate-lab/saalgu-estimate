import { clearAccountDefaults, hasAccountDefaults } from '../../../entities/contact/model/contact-defaults';

// JSON also walks nested edits and callback snapshots. Only session-authorized
// profile reads may restore these values after a refresh.
export function sessionContactValue(_key: string, value: unknown) {
  if (!hasAccountDefaults(value)) return value;
  const stored = { ...value };
  clearAccountDefaults(stored);
  return stored;
}
