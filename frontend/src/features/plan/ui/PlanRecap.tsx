import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { CargoNoteField } from '../../../entities/inventory/ui/CargoNoteField';
import type { InventoryTarget } from '../../../entities/inventory/model/types';
import { inventoryCaption } from '../../../entities/inventory/model/summary';
import { toolBtn } from '../../../shared/ui/actions';
import { textValue } from '../../../shared/model/text';

function cargoQuestion(estimate: InventoryTarget) {
  return (
    <details className="cargo-summary sg:mb-3 sg:rounded-control sg:bg-surface sg:px-4 sg:[&>summary]:min-h-touch sg:[&>summary]:cursor-pointer sg:[&>summary]:py-3">
      <DisclosureSummary>
        {textValue(inventoryCaption(estimate) || '짐 목록')}
        {' · 수정'}
      </DisclosureSummary>
      <section className="cargo-question sg:grid sg:gap-2 sg:pb-3">
        {toolBtn(
          'inventory',
          <span>{textValue(inventoryCaption(estimate) || '짐 목록 · 사진 추가')}</span>,
          '',
          'inventory-link sg:w-full sg:text-start',
          'secondary',
        )}
        <details className="cargo-note">
          <DisclosureSummary>
            {estimate.cargo ? '작성한 짐 메모 보기·수정' : '크기·분해 등 메모 (선택)'}
          </DisclosureSummary>
          <CargoNoteField surface="recap" inventory={estimate} />
        </details>
      </section>
    </details>
  );
}

export { cargoQuestion };
