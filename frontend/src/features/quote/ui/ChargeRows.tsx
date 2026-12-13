import { displayedCharges } from '../adapter/charge-lines';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { EstimateForm } from '../../../entities/estimate/model/form';

function chargeRows(lines: Preview['lines'], data?: EstimateForm) {
  return displayedCharges(lines, data).map((line, _index) => (
    <div
      key={_index}
      className="charge sg:flex sg:items-baseline sg:justify-between sg:gap-4 sg:py-2 sg:text-[1em] sg:leading-[1.45] sg:tabular-nums sg:[&>span]:min-w-0 sg:[&>span]:text-muted sg:[&>b]:shrink-0 sg:[&>b]:font-label"
    >
      <span>{line.label}</span>
      <b>{line.amount}</b>
    </div>
  ));
}

export { chargeRows };
