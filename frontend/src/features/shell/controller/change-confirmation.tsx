import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { Button } from '../../../shared/ui/Button';
import { panelLayout } from '../panel-layout';
import { textValue } from '../../../shared/model/text';
import { panelTransition } from '../../../shared/panels/panel-transition';

// Keep focus on the reversible action. Navigating away always cancels the pending choice.
function confirmChange(title: string, detail: string, action: string): Promise<boolean> {
  const sheet = document.createElement('dialog');
  sheet.className =
    'confirm-change sg:m-auto sg:w-[min(360px,calc(100%-36px))] sg:max-h-[90dvh] sg:rounded-[20px] sg:border-0 sg:bg-surface sg:px-5 sg:pt-6 sg:pb-5 sg:text-ink sg:break-keep sg:backdrop:bg-ink/35 sg:[&>.panel-footer]:grid sg:[&>.panel-footer]:grid-cols-[minmax(80px,2fr)_minmax(0,3fr)] sg:[&>.panel-footer]:gap-2.5';
  sheet.setAttribute('aria-labelledby', 'confirm-title');
  sheet.setAttribute('aria-describedby', 'confirm-detail');
  panelLayout.mount(
    sheet,
    <>
      <h2 className="panel-head sg:m-0 sg:text-[20px] sg:font-semibold sg:leading-snug" id="confirm-title">
        {textValue(title)}
      </h2>
      <p className="panel-body sg:mt-2.5 sg:mb-5 sg:text-note sg:text-muted sg:leading-normal" id="confirm-detail">
        {textValue(detail)}
      </p>
      <PanelFrame.Footer>
        <Button variant={'secondary'} type="button" className="action-secondary" autoFocus={true} data-cancel="">
          취소
        </Button>
        <Button variant={'accent'} type="button" className="action-secondary-accent" data-approve="">
          {textValue(action)}
        </Button>
      </PanelFrame.Footer>
    </>,
  );
  document.body.append(sheet);
  return new Promise((resolve) => {
    const dismiss = (result: 'approve' | 'cancel') => panelTransition.leave(sheet, () => sheet.close(result));
    const cancel = () => dismiss('cancel');
    sheet.oncancel = (event) => {
      event.preventDefault();
      cancel();
    };
    sheet.querySelector<HTMLButtonElement>('[data-cancel]')?.addEventListener('click', cancel);
    sheet.querySelector<HTMLButtonElement>('[data-approve]')?.addEventListener('click', () => dismiss('approve'));
    window.addEventListener('popstate', cancel, true);
    window.addEventListener('pagehide', cancel);
    sheet.addEventListener(
      'close',
      () => {
        window.removeEventListener('popstate', cancel, true);
        window.removeEventListener('pagehide', cancel);
        sheet.remove();
        resolve(sheet.returnValue === 'approve');
      },
      {
        once: true,
      },
    );
    panelTransition.show(sheet);
  });
}

export { confirmChange };
