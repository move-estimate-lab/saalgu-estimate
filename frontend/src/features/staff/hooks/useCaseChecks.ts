import { useRef, useState } from 'react';
import { ActionError } from '../../../shared/model/action-error';
import type { ReviewRow } from '../adapter/review-checks';
import { useCaseSession } from './useCaseSession';
import { staffRequests } from '../query/requests';

type PendingCheck = { revision: number; id: string; checked: boolean };

export function useCaseChecks() {
  const session = useCaseSession();
  const { owner, revision } = session.header;
  const [pending, setPending] = useState<PendingCheck[]>([]);
  const [failure, setFailure] = useState<{ revision: number; message: string }>();
  const writes = useRef(Promise.resolve());

  function saving(row: ReviewRow) {
    return pending.find((change) => change.revision === revision && change.id === row.id);
  }

  function toggle(row: ReviewRow) {
    if (saving(row)) return;
    const change = { revision, id: row.id, checked: !row.checked };
    setPending((current) => [...current, change]);
    setFailure(undefined);
    // A response contains the entire checklist. Apply it in click order,
    // keeping later taps visible while an earlier write is in flight.
    writes.current = writes.current.then(async () => {
      try {
        if (session.header.revision !== revision) return;
        const checked = await staffRequests.review({
          ...owner,
          revision,
          item: row.storedKey,
          checked: change.checked,
        });
        session.markReviewed(revision, checked);
      } catch (error) {
        const message =
          error instanceof ActionError
            ? error.message
            : row.label + ' 확인 상태를 저장하지 못했어요. 다시 선택해 주세요.';
        setFailure({ revision, message });
      } finally {
        setPending((current) => current.filter((entry) => entry !== change));
      }
    });
  }

  return {
    busy: pending.some((change) => change.revision === revision),
    error: failure?.revision === revision ? failure.message : undefined,
    checked: (row: ReviewRow) => saving(row)?.checked ?? row.checked,
    saving: (row: ReviewRow) => Boolean(saving(row)),
    toggle,
  };
}
