import { PackingField } from './PackingField';
import { availablePackingChoices, storagePackingExplanation } from '../../../entities/plan/model/storage-packing';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { textValue } from '../../../shared/model/text';
function storagePackingField(data, attr, field = 'storagePacking') {
  return (
    <PackingField
      field={{
        label: '포장·정리 방식',
        binding: {
          [attr]: field,
        },
        value: data.storagePacking,
        options: availablePackingChoices(data),
        help: storagePackingExplanation(data),
        hintId: attr === 'data-call' ? 'call-packing-help' : 'plan-packing-help',
      }}
    />
  );
}
function storageScopePanel(data) {
  return (
    <>
      <h2>보관할 짐은 어디까지 맡기세요?</h2>
      <div className="storage-scope sg:grid sg:gap-2">
        {availablePackingChoices(data).map(({ value, label, help }) => (
          <OptionButton variant="row" key={value} data-tool="chooseStorageScope" data-value={value}>
            <span className="sg:grid sg:min-w-0 sg:flex-1 sg:gap-1">
              <b>{textValue(label)}</b>
              <small className="sg:text-[14px] sg:text-muted">{textValue(help)}</small>
            </span>
            <ActionIcon name="next" />
          </OptionButton>
        ))}
      </div>
    </>
  );
}
export { storagePackingField, storageScopePanel };
