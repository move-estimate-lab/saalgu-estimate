import { dialConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { handoffNotes } from './services/handoff-notes';
import { dialTickets } from './storage/dial-tickets';
import { dialQuery } from './query/dial';
import { estimate } from '../../entities/quote/preview';

let busy = false;

function dialSummary(source) {
  const current = dialConditions(source);
  const notes = current.size ? handoffNotes(current, estimate(current)) : null;
  return { notes, ticket: dialTickets.current()?.receipt };
}

async function refreshDialReceipt() {
  const owner = dialTickets.current();
  if (!owner || busy) return;
  const receipt = await dialQuery.current(owner.secret);
  if (busy || receipt?.id === owner.receipt?.id) return;
  dialTickets.update(owner, receipt);
}

async function updateDialTicket(action, source) {
  if (busy) return;
  busy = true;
  try {
    const owner = dialTickets.reserve();
    if (action === 'revoke') {
      const remaining = await dialQuery.revoke(owner.secret, owner.receipt.id);
      dialTickets.update(owner, remaining);
      if (remaining) throw Error('다른 탭에서 발급한 번호가 있어요. 다시 확인해 주세요.');
      return;
    }
    const result = await dialQuery.issue({
      consent: true,
      owner: owner.secret,
      previous: owner.receipt?.id || '',
      conditions: dialConditions(source),
    });
    dialTickets.update(owner, result.receipt);
    if (result.conflict) throw Error('공유 상태가 바뀌었어요. 다시 확인해 주세요.');
  } finally {
    busy = false;
  }
}

export { dialSummary, refreshDialReceipt, updateDialTicket };
