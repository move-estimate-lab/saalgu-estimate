import { useState } from 'react';
import { confirmChange } from '../../shell/controller/change-confirmation';
import type { StaffCase } from '../model/active-case';
import { staffRequests } from '../query/requests';

export function useCaseRemoval(owner: StaffCase['owner']) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function remove() {
    if (pending) return;
    const confirmed = await confirmChange(
      '이 상담 신청을 삭제할까요?',
      '신청 원본과 상담 후 견적이 함께 삭제돼요.',
      '신청 삭제',
    );
    if (!confirmed) return;
    setPending(true);
    setError('');
    try {
      await staffRequests.remove(owner.key, owner.id);
      location.replace('?staff');
    } catch {
      setError('신청을 삭제하지 못했어요.');
      setPending(false);
    }
  }
  return { error, pending, remove };
}
