export function safeTransfer(value, depth = 0) {
  if (depth > 10) return false;
  if (typeof value === 'string') return !/[<>]/.test(value);
  if (value === null || typeof value !== 'object') return true;
  return Object.entries(value).every(
    ([key, v]) =>
      !['__proto__', 'constructor', 'prototype'].includes(key) &&
      /^[A-Za-z0-9가-힣_]+$/.test(key) &&
      safeTransfer(v, depth + 1),
  );
}
