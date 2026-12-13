import { Checkbox } from '../../../shared/ui/Checkbox';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { Button } from '../../../shared/ui/Button';
import { useEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { EstimateCard } from '../../review/ui/EstimateCard';
import { ExpandedInventory } from '../../review/ui/ExpandedInventory';
import { ShareEstimatePicker } from './ShareEstimatePicker';
import { useEstimateExport } from '../export/useEstimateExport';
import { usePdfShare } from '../export/usePdfShare';
import type { ShareChoice } from '../adapter/share-estimates';

export function EstimateExport({
  choices,
  initial,
  footer,
}: {
  choices: ShareChoice[];
  initial: ShareChoice;
  footer: RefObject<HTMLDivElement | null>;
}) {
  const [selected, setSelected] = useState(initial);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    setActions(footer.current);
  }, [footer]);
  return (
    <div className="estimate-export sg:min-w-0">
      {choices.length > 1 && (
        <ShareEstimatePicker choices={choices} selected={selected} onSelect={setSelected} />
      )}
      <ShareDocument key={selected.id} choice={selected} actions={actions} />
    </div>
  );
}

function ShareDocument({ choice, actions }: { choice: ShareChoice; actions: HTMLDivElement | null }) {
  const snapshot = choice.snapshot;
  const { doc, preview, save, copy, message, price } = useEstimateExport(snapshot);
  const pdf = usePdfShare(preview, snapshot, doc.title);
  return (
    <>
      <article
        className="export-document export-preview sg:my-3 sg:rounded-control sg:border sg:border-solid sg:border-divider sg:border-t-[3px] sg:border-t-focus sg:bg-surface sg:p-4 sg:text-start sg:text-[15px] sg:leading-[1.55] sg:text-ink sg:[overflow-wrap:anywhere] sg:break-keep"
        ref={preview}
      >
        <EstimateCard
          layout="wide"
          estimate={{
            data: snapshot.data,
            document: doc,
            price: snapshot.price,
            readOnly: true,
            costNotes: price.included,
          }}
        >
          {doc.price && <EstimateCard.Cost />}
          {doc.price && (
            <dl className="export-cost-details sg:mb-4 sg:mt-2" aria-label="금액 내역">
              {doc.price.rows.map((row, i) => (
                <div
                  className="export-row sg:grid sg:grid-cols-[5.2em_minmax(0,1fr)] sg:gap-3 sg:break-inside-avoid sg:border-t sg:border-solid sg:border-divider sg:py-2 sg:[&_dt]:text-muted sg:[&_dd]:m-0 sg:[&_dd]:whitespace-pre-wrap sg:[&_dd]:[overflow-wrap:anywhere]"
                  key={i}
                >
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <EstimateCard.Answers title={doc.title}>
            <EstimateCard.DocumentFacts />
            <EstimateCard.Route />
            <EstimateCard.Plan />
            <EstimateCard.Date />
            <EstimateCard.Storage />
            <EstimateCard.Inventory>
              <ExpandedInventory inventory={doc} />
            </EstimateCard.Inventory>
          </EstimateCard.Answers>
        </EstimateCard>
      </article>
      <details className="export-more sg:my-2">
        <DisclosureSummary variant="muted">다른 형식·인쇄</DisclosureSummary>
        <div className="export-formats sg:grid sg:grid-cols-2 sg:gap-2 sg:[&_small]:text-muted">
          <Button variant="secondary" size="compact" type="button" onClick={() => save('png')}>
            이미지 저장 <small>PNG</small>
          </Button>
          <Button variant="secondary" size="compact" type="button" onClick={() => save('txt')}>
            텍스트 저장 <small>TXT</small>
          </Button>
          <Button variant="secondary" size="compact" type="button" onClick={copy}>
            내용 복사
          </Button>
          <Button variant="secondary" size="compact" type="button" onClick={() => save('pdf')}>
            인쇄 · PDF 저장
          </Button>
        </div>
      </details>
      {message && <p role="status">{message}</p>}
      {actions &&
        createPortal(
          <>
            <label className="export-price-option sg:m-0 sg:flex sg:min-h-touch sg:items-center sg:gap-2 sg:text-[1rem] sg:font-action">
              <Checkbox
                checked={price.included}
                onChange={(event) => price.change(event.currentTarget.checked)}
              />
              살구 예상 금액 포함
            </label>
            {pdf.error && (
              <p role="alert">
                {pdf.error}{' '}
                {pdf.download && (
                  <Button variant="link" type="button" onClick={pdf.download}>
                    PDF 저장
                  </Button>
                )}
              </p>
            )}
            <Button
              variant={'primary'}
              type="button"
              className="go share-pdf sg:m-0 sg:flex sg:w-full sg:items-center sg:justify-center sg:gap-2"
              onClick={pdf.send}
              disabled={!pdf.enabled}
            >
              {pdf.label}
            </Button>
          </>,
          actions,
        )}
    </>
  );
}
