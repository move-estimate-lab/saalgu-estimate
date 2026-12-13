import { createIdentifier } from '../../../shared/browser/identifier';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { tripText } from '../../../entities/schedule/model/requested-time';
import { setRideChoice, type RideChoice } from '../../../entities/plan/model/van-trip';
import { consultationRequests } from '../../../entities/estimate/model/requests';
import { applyPlanAnswer, type PlanAnswer } from '../../../entities/plan/services/selection';
import { ActionError } from '../../../shared/model/action-error';
import { captureCaseSection, confirmCaseSection } from '../services/confirm-section';
import { releasePhotoSession } from '../../inventory/photo-session';
import { useLayoutEffect, useRef, useState } from 'react';
import { panelTransition } from '../../../shared/panels/panel-transition';
import { useStopChoiceEditor } from '../../address/hooks/useStopAnswers';
import { useCaseSession } from './useCaseSession';
import type { CasePanelDraft } from '../model/case-edits';
import { answerCommand } from '../adapter/answer-command';
import { staffRequests } from '../query/requests';
import { staffEstimateUrl } from '../model/estimate-route';

export function useCaseEditPanel(draft: CasePanelDraft) {
  const session = useCaseSession();
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const request = useRef(false);
  const closing = useRef(false);
  const result = useRef<Awaited<ReturnType<typeof staffRequests.answer>> | undefined>(undefined);
  const [initialSection] = useState(() => captureCaseSection(draft));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<'retry' | { message: string }>();
  useLayoutEffect(() => {
    const sheet = dialog.current;
    if (!sheet) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const marker = createIdentifier();
    const state = { ...history.state, casePanel: marker };
    history.pushState(state, '');
    panelTransition.show(sheet);
    const heading = sheet.getAttribute('aria-labelledby');
    if (heading) sheet.ownerDocument.getElementById(heading)?.focus({ preventScroll: true });
    const back = (event: PopStateEvent) => {
      if (event.state?.casePanel === marker) return;
      event.stopImmediatePropagation();
      if (request.current) {
        history.pushState(state, '');
        return;
      }
      closing.current = true;
      panelTransition.leave(sheet, () => {
        sheet.close();
        if (!session.close(draft, result.current)) return;
        if (result.current) history.replaceState(history.state, '', staffEstimateUrl(session.header.owner.id));
        trigger?.focus({ preventScroll: true });
      });
    };
    window.addEventListener('popstate', back, true);
    return () => {
      window.removeEventListener('popstate', back, true);
      if (sheet.open) sheet.close();
      if (draft.photoSession) releasePhotoSession(draft.photoSession);
    };
  }, [draft, session]);

  function close() {
    if (request.current || closing.current) return;
    closing.current = true;
    history.back();
  }
  async function submit(changes: CasePanelDraft) {
    const record = session.header;
    if (
      session.panel !== draft ||
      request.current ||
      closing.current ||
      draft.photoSession?.workingPhoto ||
      (form.current && !form.current.reportValidity())
    )
      return;
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    const issue = confirmCaseSection(changes, initialSection);
    if (issue) {
      setFailure({ message: issue });
      return;
    }
    request.current = true;
    setPending(true);
    clearError();
    try {
      result.current = await staffRequests.answer(answerCommand(record, changes));
      request.current = false;
      if (session.panel === draft && dialog.current?.isConnected) close();
    } catch (err) {
      request.current = false;
      setPending(false);
      setFailure(err instanceof ActionError ? { message: err.message } : 'retry');
    }
  }
  function clearError() {
    if (failure) setFailure(undefined);
  }
  function refresh() {
    clearError();
    session.changes.publish();
  }
  const field = useStopChoiceEditor(
    draft.data,
    draft.section.kind === 'stopChoice' ? draft.section : undefined,
    refresh,
  );
  return {
    field,
    dialog,
    form,
    close,
    pending,
    clearError,
    refresh,
    save: () => submit(draft),
    saveAddress: (data: EstimateForm) => submit({ ...draft, data }),
    choosePlan(answer: PlanAnswer) {
      if (applyPlanAnswer(draft.data, answer, { serviceOnly: true })) refresh();
    },
    plan: {
      selectSize(value: string) {
        if (applyPlanAnswer(draft.data, { kind: 'size', value })) refresh();
      },
      updateTime(value: string) {
        tripText.write(draft.data, 'pickupTime', value);
        clearError();
      },
      selectRide(choice: RideChoice) {
        setRideChoice(draft.data, choice);
        refresh();
      },
    },
    notes: {
      toggle(tag: string) {
        consultationRequests.toggle(draft.data, tag);
        refresh();
      },
      updateRequest: (text: string) => consultationRequests.setNote(draft.data, text),
      updateCall(label: string, text: string) {
        draft.notes[label] = text;
      },
    },
    retry: failure === 'retry',
    error: failure && failure !== 'retry' ? failure.message : '',
  };
}
