import { CargoDescription } from '../../../entities/inventory/ui/CargoDescription';
import type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';
type Inventory = Pick<EstimateDocument, 'cargo' | 'emptyCargo' | 'cargoNote' | 'packing'>;
export function ExpandedInventory({ inventory }: { inventory: Inventory }) {
  return (
    <>
      <table className="export-group export-cargo sg:mt-3 sg:w-full sg:table-fixed sg:border-separate sg:border-spacing-0 sg:text-start sg:text-[1em] sg:leading-[1.5] sg:[&_td]:align-top sg:[&_td]:py-1 sg:[&_th]:font-label sg:[&_tr]:break-inside-avoid">
        <colgroup>
          <col />
          <col className="cargo-quantity-column sg:w-[4em]" />
        </colgroup>
        <thead>
          <tr>
            <th colSpan={2} className="sg:text-start">
              <h3 className="sg:mb-1 sg:mt-0 sg:break-after-avoid sg:text-[1em] sg:font-label">
                짐 목록
              </h3>
            </th>
          </tr>
          {inventory.cargo.length > 0 && (
            <tr className="cargo-columns sg:text-muted sg:text-[.87em] sg:[&_th]:border-b sg:[&_th]:border-divider sg:[&_th]:border-solid sg:[&_th]:pb-1">
              <th scope="col" className="sg:text-start">
                품목 · 규격
              </th>
              <th
                scope="col"
                className="cargo-quantity sg:whitespace-nowrap sg:text-end sg:tabular-nums"
              >
                수량
              </th>
            </tr>
          )}
        </thead>
        <tbody>
          {inventory.cargo.length ? (
            inventory.cargo.map((item, i) => (
              <tr key={i}>
                <td>
                  <CargoDescription item={item} variant="document" />
                </td>
                <td className="cargo-quantity sg:whitespace-nowrap sg:text-end sg:tabular-nums">
                  {item.count}개
                </td>
              </tr>
            ))
          ) : inventory.emptyCargo ? (
            <tr>
              <td colSpan={2}>{inventory.emptyCargo}</td>
            </tr>
          ) : null}
          {inventory.packing.map(answer => (
            <tr key={answer}>
              <td colSpan={2} className="sg:text-note sg:text-muted">{answer}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {inventory.cargoNote && (
        <p className="cargo-remark sg:mt-1 sg:flex sg:items-baseline sg:gap-2 sg:text-[.94em] sg:[&>span:first-child]:shrink-0 sg:[&>span:first-child]:text-muted sg:[&>span:last-child]:whitespace-pre-line">
          <span>짐 메모</span>
          <span>{inventory.cargoNote}</span>
        </p>
      )}
    </>
  );
}
