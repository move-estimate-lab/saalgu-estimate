export let openToken: string | null;
export let pendingImportId: string | null;
export let staffPage = false;
export let editorRequestId = '';
export let specialPage = false;

export function readWorkspaceRoute() {
  openToken = new URLSearchParams(location.hash.slice(1)).get('open');
  const params = new URLSearchParams(location.search);
  staffPage = params.has('staff') || params.has('desk');
  editorRequestId = staffPage ? params.get('edit') || params.get('case') || '' : '';
  pendingImportId = !openToken && !staffPage ? history.state?.pendingImport : null;
  specialPage = !!(staffPage || openToken || pendingImportId);
  const key = staffPage ? location.hash.slice(1) : '';
  if (openToken || staffPage) history.replaceState(null, '', location.pathname + location.search);
  return key;
}
