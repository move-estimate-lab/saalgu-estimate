import type { InventoryItem } from '../../../entities/inventory/model/types';
import { specificationOptions } from '../adapter/specification-options';
import { catalogCategories } from '../../../entities/inventory/model/catalog-display';
import { textValue } from '../../../shared/model/text';
import { itemWorkNotes } from '../../../entities/inventory/adapter/work-options';

function catalogTypeField(item: InventoryItem, index: number) {
  const choices = specificationOptions(item);
  if (!choices) return '';
  const option = (value: string) => (
    <option key={value} value={value} selected={value === item.description}>
      {textValue(value)}
    </option>
  );
  return (
    <>
      <span>{textValue(item.name)}</span>
      <select
        data-size-unspecified={item.sizeUnspecified ? '' : undefined}
        data-size-only={item.sizeOnly ? textValue(item.sizeOnly) : undefined}
        data-choose-type={choices.asksType ? '' : undefined}
        data-spec-unknown={item.specUnknown ? '' : undefined}
        data-item-title={item.name}
        aria-label={textValue(item.name) + ' 종류와 규격'}
        data-appliance-index={index}
      >
        <option value="">잘 모르겠어요</option>
        {choices.groups.map(({ base, sized, values }) =>
          sized ? <optgroup key={base} label={base}>{values.map(option)}</optgroup> : option(values[0]),
        )}
      </select>
    </>
  );
}
function catalogWorkFields(item: InventoryItem) {
  const note = itemWorkNotes(item);
  return note ? <small className="sg:block sg:mb-2 sg:text-note sg:text-muted sg:break-keep">{note}</small> : null;
}
function catalogFamilyOptions() {
  return catalogCategories.map(({ label, hint, names }) => (
    <optgroup key={label} label={label} data-description={hint || undefined}>
      {names.map((name) => (
        <option key={name}>{textValue(name)}</option>
      ))}
    </optgroup>
  ));
}
export { catalogTypeField, catalogWorkFields, catalogFamilyOptions };
