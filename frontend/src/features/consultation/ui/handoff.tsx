import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { CheckboxLabel } from '../../../shared/ui/CheckboxLabel';
import { textValue } from '../../../shared/model/text';
import { lines as textLines } from '../../../shared/ui/lines';
import { consultationGroups } from '../brief';
import { followUpList } from './FollowUpQuestions';

import { btn } from '../../shell/ui/base';
import { dialCodeLabel, dialExpiryLabel } from '../services/dial-format';
import { Button } from '../../../shared/ui/Button';
import type { dialSummary } from '../handoff';

function consultationQuestions(questions, hasNotes = false) {
  return consultationGroups(questions, hasNotes).map(({ title, items }) => <div key={title}>{followUpList(title, items)}</div>);
}

function notesView(notes) {
  const items = notes.sections.map(({ title, lines }) => (
    <div
      key={title}
      className="note-group sg:grid sg:grid-cols-[minmax(0,6.4em)_minmax(0,1fr)] sg:gap-2 sg:[@container_notes_(max-width:280px)]:grid-cols-1 sg:[@container_notes_(max-width:280px)]:gap-1 sg:break-keep sg:text-pretty sg:[overflow-wrap:anywhere] sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:py-2 sg:text-note"
    >
      <b>{textValue(title)}</b>
      <div>{textLines(lines)}</div>
    </div>
  ));
  const pending = consultationQuestions(notes.questions, true);
  return (
    <>
      <div className="sg:min-w-0 sg:[container:notes/inline-size]">{items}</div>
      {pending.length ? (
        <section className="to-ask sg:grid sg:gap-3 sg:content-start sg:rounded-control sg:bg-canvas sg:p-4">
          <b>상담에서 확인할 내용</b>
          {pending}
        </section>
      ) : (
        ''
      )}
    </>
  );
}

function phoneDemo({ notes, ticket }: ReturnType<typeof dialSummary>) {
  if (!notes && !ticket) return {
    body: <p className="sg:break-keep">조건을 입력하면 상담번호를 받을 수 있어요.</p>,
    footer: btn('simulateDial', '전화 안내 확인', 'go', 'primary'),
  };
  const consent = (
    <>
      <CheckboxLabel className="share-check sg:mt-3 sg:font-action">
        <Checkbox id="shareDial" />
        주소·짐·메모와 예상 비용을 과제용 서버에 30분간 저장하고 상담 직원과 공유하는 데 동의해요.
      </CheckboxLabel>
      <FeedbackSlot />
    </>
  );
  const prepare = notes && (
    <div className="dial-summary sg:grid sg:gap-2 sg:rounded-control sg:bg-paper sg:px-4 sg:py-1 sg:break-keep">
      <details>
        <DisclosureSummary>공유할 이사 정보</DisclosureSummary>
        {notesView(notes)}
      </details>
    </div>
  );
  const share = (
    <Button type="button" variant="primary" data-act="shareDial" className="go sg:w-full sg:aria-busy:opacity-60">
      {ticket ? '새 번호 받기' : '상담번호 받기'}
    </Button>
  );
  if (ticket) return {
    body: (
      <div>
        <section className="ticket sg:grid sg:justify-items-center sg:gap-1 sg:rounded-2xl sg:bg-peach sg:px-4 sg:py-5">
          <span className="sg:text-note sg:text-accent">체험용 상담번호</span>
          <strong className="sg:text-[32px] sg:tracking-[.06em] sg:tabular-nums">
            {dialCodeLabel(ticket.code)}
          </strong>
          <span className="sg:text-note sg:text-muted">
            {dialExpiryLabel(ticket.expires)}까지 조회 가능
          </span>
        </section>
        {notes && (
          <details className="sg:mt-4 sg:pb-2">
            <DisclosureSummary>수정한 내용으로 다시 공유</DisclosureSummary>
            <p className="sg:mb-3 sg:text-note sg:text-muted">새 번호를 받으면 이전 번호는 폐기돼요.</p>
            {prepare}
            {consent}
            <div className="sg:mt-3">{share}</div>
          </details>
        )}
      </div>
    ),
    footer: (
      <div className="sg:grid sg:grid-cols-2 sg:gap-2">
        <Button type="button" variant="secondary" data-act="revoke">번호 폐기</Button>
        <Button type="button" variant="primary" data-act="back">닫기</Button>
      </div>
    ),
  };
  return {
    body: (
      <div>
        <h2 className="sg:mb-3 sg:text-lg sg:break-keep">입력한 이사 정보를 전달할까요?</h2>
        {prepare}
        {consent}
      </div>
    ),
    footer: (
      <div className="sg:grid sg:grid-cols-2 sg:gap-2 sg:max-[365px]:[&_button]:px-1 sg:max-[365px]:[&_button]:text-note">
        {btn('simulateDial', '공유 없이 계속', 'link action-secondary', 'secondary')}
        {share}
      </div>
    ),
  };
}

export { phoneDemo, notesView };
