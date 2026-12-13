import { Button } from '../../../shared/ui/Button';
import type { ReactNode } from 'react';
import { sheetBodyClass } from '../../../shared/ui/panel-style';
import { PanelFrame } from '../../../shared/ui/PanelFrame';

export type EstimatePanelModel = {
  title: string;
  closeLabel?: string;
  headerAction?: ReactNode;
  back?: { command: string; value?: string; label: string; icon: ReactNode };
  content: ReactNode;
} & ({ kind: 'sheet'; footer?: ReactNode } | { kind: 'tool' });

function PanelHeading({ panel }: { panel: EstimatePanelModel }) {
  const tool = panel.kind === 'tool';
  const titleId = tool ? 'quoteToolsTitle' : 'sheetTitle';
  const command = tool ? { 'data-tool': 'close', 'data-value': '' } : { 'data-act': 'back' };
  return (
    <PanelFrame.Heading className={tool ? 'tool-head' : 'row'}>
      {panel.back && (
        <Button
          variant="text"
          size="icon"
          shape="round"
          type="button"
          className="text-action panel-back sg:col-start-1 sg:row-start-1 sg:-ml-2"
          data-tool={panel.back.command}
          data-value={panel.back.value ?? ''}
          aria-label={panel.back.label}
        >
          {panel.back.icon}
        </Button>
      )}
      <PanelFrame.Title id={titleId}>{panel.title}</PanelFrame.Title>
      {panel.headerAction && (
        <div className="sg:col-start-1 sg:row-start-1 sg:whitespace-nowrap">{panel.headerAction}</div>
      )}
      <PanelFrame.Close
        {...command}
        className={tool ? 'text-action panel-close' : 'link sheet-close'}
        aria-label={panel.closeLabel || '닫기'}
      />
    </PanelFrame.Heading>
  );
}

export function EstimatePanel({ panel }: { panel: EstimatePanelModel }) {
  return (
    <PanelFrame>
      <PanelHeading panel={panel} />
      {panel.kind === 'tool' ? (
        panel.content
      ) : (
        <>
          <PanelFrame.Body className={sheetBodyClass}>
            <div className="err sg:empty:hidden sg:break-keep sg:text-pretty" role="alert" />
            {panel.content}
          </PanelFrame.Body>
          {panel.footer != null && <PanelFrame.Footer>{panel.footer}</PanelFrame.Footer>}
        </>
      )}
    </PanelFrame>
  );
}
