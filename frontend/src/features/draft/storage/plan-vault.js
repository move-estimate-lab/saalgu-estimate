import { localRead, localWrite } from '../../../shared/storage/device';

const key = 'saalgu.plans.1';
const listeners = new Set();

function subscribe(listener) {
  const changed = (event) => {
    if (!event.key || event.key === key) listener();
  };
  window.addEventListener('storage', changed);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', changed);
  };
}

function replace(records) {
  if (!localWrite(key, records)) return false;
  listeners.forEach((listener) => listener());
  return true;
}

export const planVault = { read: () => localRead(key, []), replace, subscribe };
