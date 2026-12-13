import { useState, useRef } from 'react';
import { staffRequests } from '../query/requests';
import type { StaffStatus } from '../contracts/request';
import { useCaseSession } from './useCaseSession';

// One status source for the sidebar, version tabs and the active edit.
export function useStaffStatus() {
  const session = useCaseSession();
  const record = session.header;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  async function select(status: StaffStatus) {
    if (status === record.status || busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      const current = await staffRequests.status.set({
        ...record.owner,
        expectedStatus: record.status,
        status,
      });
      session.setStatus(current.value);
      if (current.conflict) setError('다른 상담사가 바꾼 상태를 확인해 주세요.');
    } catch {
      setError('상담 상태를 변경하지 못했어요.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { value: record.status, pending, error, select };
}
