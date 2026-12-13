export function notifySearchHost(message: object) {
  if (parent !== window)
    parent.postMessage(message, location.ancestorOrigins?.[0] === 'null' ? '*' : location.origin);
}
