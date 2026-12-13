let modal: HTMLDialogElement;

function mountShell() {
  const sheet = document.querySelector<HTMLDialogElement>('dialog[data-estimate-sheet]');
  if (!sheet) throw new Error('Missing estimate sheet host');
  modal = sheet;
}

export { modal, mountShell };
