import { names } from '@move-estimate-lab/quote-domain';
import type { StopView } from '../adapter/stop-view';
import { historyRow } from '../../navigation/ui/QuestionControls';
import { answerTurn } from '../../navigation/ui/conversation';
import { floor, streetParts, unitAddress } from '../../../entities/address/model/place';

export function carryAnswerTurn({index:i, estimate:d}: StopView) {
  const level = floor(d['f' + i]) || '층수 미정';
  const place = streetParts(d, i).join(' · ');
  return answerTurn({
    label: names[i] + ' · ' + level,
    description: names[i] + ' 층수 ' + level + ' 수정',
    action: 'togglePlace',
    kind: 'trip-recap',
    rows: (
      <>
        {historyRow('search', names[i] + ' 주소', place)}
        {historyRow('unit' + i, '상세주소', unitAddress.text(d, i) || '미입력')}
        {historyRow('togglePlace', '층수', level)}
      </>
    ),
  });
}
