import { useId } from 'react';
import { caseSectionView } from '../model/case-section';
import { PlanSelectionContext } from '../../plan/hooks/usePlanChoice';
import { AddressEditForm } from '../../address/ui/AddressEditForm';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { Button } from '../../../shared/ui/Button';
import { EditablePackingCheck } from '../../inventory/ui/EditablePackingCheck';
import { InlineInventoryEditor } from '../../inventory/ui/InlineInventoryEditor';
import { useCaseEditPanel } from '../hooks/useCaseEditPanel';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { pairedFieldSheet, sheetDialogClass, sheetBodyClass } from '../../../shared/ui/panel-style';
import { NoteField } from '../../../shared/ui/NoteField';
import { RequestFields } from '../../consultation/ui/AdditionalRequests';
import type { CasePanelDraft } from '../model/case-edits';
import { CasePlanFields } from './CasePlanFields';
import { ScheduleEditor } from '../../plan/ui/ScheduleEditor';
import { StopChoiceOptions } from '../../address/ui/StopChoiceOptions';
import { CaseFloorField, CaseCarryFields } from './CaseStopFields';

export function CaseEditPanel({ draft }: { draft: CasePanelDraft }) {
  const {
    dialog,
    field,
    form,
    close,
    save,
    saveAddress,
    pending,
    retry,
    error,
    clearError,
    refresh,
    choosePlan,
    plan,
    notes: noteActions,
  } = useCaseEditPanel(draft);
  const { section, data, notes } = draft;
  const addressStop = section.kind === 'address' ? section.index : undefined;
  const { key, title, saveLabel } = caseSectionView(section);
  const titleId = useId();
  const formId = useId();
  return (
    <dialog
      ref={dialog}
      data-sheet="staff-condition"
      data-editor={key}
      className={`case-edit-panel ${sheetDialogClass} ${section.kind === 'schedule' ? pairedFieldSheet : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== dialog.current) return;
        e.preventDefault();
        close();
      }}
    >
      <PanelFrame>
        <PanelFrame.Heading className="case-panel-heading">
          <PanelFrame.Title id={titleId}>{title}</PanelFrame.Title>
          <PanelFrame.Close className="sheet-close" onClick={close} />
        </PanelFrame.Heading>
        <PanelFrame.Body className={section.kind === 'inventory' ? 'sheet-body' : sheetBodyClass}>
          {addressStop !== undefined ? (
            <div inert={pending} aria-busy={pending} onInputCapture={clearError}>
              <AddressEditForm
                estimate={data}
                index={addressStop}
                formId={formId}
                includeUnit
                onApply={saveAddress}
              />
            </div>
          ) : (
            <form
              inert={pending}
              aria-busy={pending}
              id={formId}
              className="sg:grid sg:gap-4 sg:m-0 sg:[@media(max-height:540px)]:gap-2"
              ref={form}
              onInputCapture={clearError}
              onSubmit={(e) => e.preventDefault()}
            >
              {section.kind === 'floor' && (
                <CaseFloorField estimate={data} index={section.index} onChange={refresh} onConfirm={save} />
              )}
              {field && <StopChoiceOptions choice={field.choice} onSelect={field.select} />}
              {section.kind === 'transport' && (
                <CaseCarryFields estimate={data} index={section.index} onChange={refresh} />
              )}
              {section.kind === 'inventory' && (
                <div className="cargo-picker sg:m-0 sg:border-0 sg:py-3 sg:shadow-none">
                  <InlineInventoryEditor onChange={refresh} estimate={data} photos={draft.photoSession}>
                    <EditablePackingCheck estimate={data} onChange={refresh} />
                  </InlineInventoryEditor>
                </div>
              )}
              <PlanSelectionContext.Provider value={choosePlan}>
                {section.kind === 'plan' && <CasePlanFields estimate={data} plan={plan} />}
                {section.kind === 'schedule' && (
                  <ScheduleEditor estimate={data} onChange={refresh} surface="answer" />
                )}
              </PlanSelectionContext.Provider>
              {section.kind === 'notes' && (
                <>
                  <RequestFields
                    request={data}
                    onToggle={noteActions.toggle}
                    onNoteChange={noteActions.updateRequest}
                  />
                  <div className="sg:grid sg:gap-3 sg:border-t sg:border-divider sg:pt-4 sg:[@media(max-height:540px)]:border-0 sg:[@media(max-height:540px)]:pt-0">
                    {Object.entries(notes).map(([label, value]) => (
                      <NoteField
                        key={label}
                        label={label}
                        maxLength={estimateLimits.request}
                        placeholder="통화에서 확인한 내용"
                        defaultValue={value}
                        onChange={(e) => noteActions.updateCall(label, e.target.value)}
                      />
                    ))}
                  </div>
                </>
              )}
            </form>
          )}
        </PanelFrame.Body>
        <PanelFrame.Footer>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <Button
            variant="primary"
            type={addressStop !== undefined ? 'submit' : 'button'}
            form={addressStop !== undefined ? formId : undefined}
            className="go sg:w-full"
            disabled={pending || !!draft.photoSession?.workingPhoto}
            onClick={addressStop === undefined ? save : undefined}
          >
            <span aria-live="polite">
              {pending ? (
                '저장 중…'
              ) : retry ? (
                <>
                  <span className="sg:sr-only">저장 결과 확인 실패. </span>다시 저장
                </>
              ) : (
                saveLabel
              )}
            </span>
          </Button>
        </PanelFrame.Footer>
      </PanelFrame>
    </dialog>
  );
}
