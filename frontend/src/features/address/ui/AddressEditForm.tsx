import { useRef } from 'react';
import { names } from '@move-estimate-lab/quote-domain';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { fieldLabel } from '../../../shared/ui/field-style';
import { StreetActions, DeferStreet } from './AddressEntryActions';
import { Button } from '../../../shared/ui/Button';
import { TextInput } from '../../../shared/ui/TextInput';
import { useAddressEdit } from '../hooks/useAddressEdit';
import { PostalAddressSearch } from './PostalAddressSearch';
import { StopLocationField } from './StopLocationField';
import { UnitAddressField } from './AddressFields';

type Props = {
  estimate: EstimateForm;
  index: StopNumber;
  formId: string;
  includeUnit: boolean;
  onApply(estimate: EstimateForm): void;
};

export function AddressEditForm({ estimate, index, includeUnit, formId, onApply }: Props) {
  const street = useRef<HTMLInputElement>(null);
  const { field, unit, location, region, actions } = useAddressEdit(estimate, index, onApply);
  const { entry, error, previous } = field;
  const deferredStreet = entry.deferred && !entry.text ? previous : undefined;
  return (
    <form id={formId} onSubmit={actions.submit} className="address-entry sg:m-0 sg:grid sg:min-w-0 sg:gap-4">
      <div className="sg:grid sg:min-w-0 sg:gap-2">
        <label className={fieldLabel}>
          <span className="sg:flex sg:flex-wrap sg:items-center sg:justify-between sg:gap-x-2">
            <span id={formId + '-street-label'}>주소 직접 입력</span>
            {deferredStreet && <span className="sg:text-note sg:text-muted">미정</span>}
            {error && (
              <span
                id={formId + '-street-error'}
                className="sg:text-note sg:font-normal sg:text-error"
                role="alert"
              >
                {error}
              </span>
            )}
          </span>
          <TextInput
            aria-labelledby={formId + '-street-label'}
            ref={street}
            name="street"
            autoComplete="off"
            maxLength={estimateLimits.text}
            placeholder={deferredStreet ? '이전 주소 · ' + deferredStreet : '동네나 주소를 직접 입력'}
            value={entry.deferred ? '' : entry.text}
            enterKeyHint="done"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? formId + '-street-error' : undefined}
            onChange={(event) => actions.type(event.currentTarget.value)}
          />
        </label>
        <StreetActions>
          <PostalAddressSearch
            search={{ label: names[index], query: entry.text }}
            variant="action"
            onSelect={actions.select}
            onManual={() => street.current?.focus()}
          />
          {deferredStreet ? (
            <Button type="button" variant="assist" aria-description={deferredStreet} onClick={actions.restore}>
              기존 주소 사용
            </Button>
          ) : (
            <DeferStreet index={index} selected={entry.deferred} onDefer={actions.defer} />
          )}
        </StreetActions>
      </div>
      {includeUnit && (
        <>
          <div hidden={!unit.visible}>
            <UnitAddressField
              key={unit.key}
              data={unit.estimate}
              i={index}
              disabled={!unit.enabled}
              attributes={{ name: 'unit', 'aria-label': '상세주소' }}
            />
          </div>
          {location && (
            <div hidden={Boolean(region)}>
              <StopLocationField key={unit.key} name="location" disabled={!location.enabled}
                field={location.field} value={location.value} />
            </div>
          )}
          {region && <StopLocationField name="location" field={region.field} value={region.value} />}
        </>
      )}
    </form>
  );
}
