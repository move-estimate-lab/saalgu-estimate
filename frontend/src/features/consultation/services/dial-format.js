function dialCodeLabel(code) {
  return code.slice(0, 3) + ' ' + code.slice(3);
}

function dialExpiryLabel(expires) {
  return new Date(expires).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

export { dialCodeLabel, dialExpiryLabel };
