export function receiptMemo(data) {
  return [...new Set([data.cargo, data.requestNote].filter(Boolean))].join('\n');
}
