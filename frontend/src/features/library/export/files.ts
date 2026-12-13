function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function printPreview(preview: HTMLElement) {
  const sheet = preview.cloneNode(true) as HTMLElement;
  sheet.className = 'export-document estimate-print';
  document.querySelector('.estimate-print')?.remove();
  document.body.append(sheet);
  const cleanup = () => sheet.remove();
  window.addEventListener('afterprint', cleanup, {once: true});
  try {
    window.print();
  } catch (error) {
    window.removeEventListener('afterprint', cleanup);
    cleanup();
    throw error;
  }
}

export const estimateFiles = {download, printPreview};
