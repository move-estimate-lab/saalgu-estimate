import { useRef, useState } from 'react';
import { phoneOK } from '../../../entities/contact/model/phone';
import { saveReceiptPhone } from '../query/phone';
import type { ReceiptOwner, SavedContact } from '../contracts/phone';

export function useReceiptCorrection(
  owner: ReceiptOwner | undefined,
  onSaved: (contact: SavedContact) => void,
) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const busy = useRef(false);

  async function save(value: string) {
    const phone = value.trim();
    if (busy.current || !owner) return;
    if (!phoneOK({ phone })) return 'invalid';
    busy.current = true;
    setStatus('saving');
    try {
      const saved = await saveReceiptPhone({ ...owner, phone });
      onSaved(saved);
      setStatus('saved');
      return saved;
    } catch {
      setMessage('연락처 변경을 확인하지 못했어요.');
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }
  return {
    status,
    message,
    save,
    clear: () => {
      if (!busy.current) setStatus('idle');
    },
  };
}
