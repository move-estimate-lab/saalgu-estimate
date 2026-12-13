import { stage } from '../../navigation/model/stages';
import { d } from '../../estimate/model/draft';
import { receiptAccess } from '../model/access';
import { pageHistory } from '../../navigation/model/history-state';
import { questionFlow } from '../../navigation/model/question-flow';
import { replaceContent } from '../../../shared/ui/root';
import { receiptView, receiptDetails } from '../ui/receipt';
import type { SavedContact } from '../contracts/phone';

export function success() {
  const record = d;
  const saved = receiptAccess.owner;
  const owner =
    saved && (saved.run ?? saved.id) === pageHistory.run
      ? { id: saved.id, editKey: saved.editKey }
      : undefined;
  return receiptView(record, owner, (updated: SavedContact) => {
    if (questionFlow.step !== stage.receipt || d !== record) return;
    Object.assign(record, updated);
    replaceContent(document.querySelector<HTMLElement>('.receipt-info dl'), receiptDetails(record));
  });
}
