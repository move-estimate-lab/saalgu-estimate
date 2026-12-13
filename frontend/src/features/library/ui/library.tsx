import type { SavedCard } from '../adapter/saved-card';
import { SavedPlanCard } from './SavedPlanCard';
import { PlanFacts } from './PlanFacts';
import { PlanSummary } from './PlanSummary';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { TextInput } from '../../../shared/ui/TextInput';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { libraryTime } from '../services/comparison';
import { comparedPlans } from '../adapter/comparison';
import { textValue } from '../../../shared/model/text';
import { hint, toolBtn } from '../../../shared/ui/actions';
import { band } from '@move-estimate-lab/quote-domain';
import { PlanComparison } from './PlanComparison';
import { localSharing } from '../model/share-environment';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { optionPrices } from '../../quote/ui/CostBreakdown';
import { carryCostSummary } from '../../../entities/quote/model/charges';
import { PanelFrame } from '../../../shared/ui/PanelFrame';

function shareActions() {
  const local = localSharing;
  return (
    <>
      <details className="share-links sg:my-3 sg:border-t sg:border-solid sg:border-divider sg:pt-2">
        <DisclosureSummary variant="muted">
          {local ? '가족용 링크 · 이어쓰기' : '링크로 공유·이어쓰기'}
        </DisclosureSummary>
        {hint(local ? '이 기기에서만 열리는 링크예요.' : '링크와 접근 번호를 따로 전달해 주세요.')}
        <div className="share-actions sg:grid sg:gap-2">
          {toolBtn('makeLink', '가족용 읽기 전용 링크 만들기', 'family', 'action-secondary', 'secondary')}
          {toolBtn('makeLink', '이어쓰기 링크 만들기', 'resume', 'action-secondary', 'secondary')}
        </div>
      </details>
    </>
  );
}

function librarySaveAction(current, saved) {
  const control = saved ? (
    <p
      className="saved-status sg:m-0 sg:flex sg:min-h-[52px] sg:items-center sg:justify-center sg:gap-1.5 sg:rounded-control sg:bg-paper sg:text-note sg:font-action sg:text-muted sg:[&_svg]:size-4 sg:[&_svg]:text-accent"
      role="status"
    >
      <ActionIcon name="check" />
      저장됨
    </p>
  ) : (
    toolBtn('savePlan', current.rangeOnly ? '방식별 금액 저장' : '이 견적 저장', '', 'go', 'primary')
  );
  return (
    <LiveRegion>
      <div className="library-save sg:mt-3 sg:grid sg:gap-2">{control}</div>
    </LiveRegion>
  );
}

export function librarySavedRows(cards: SavedCard[], canCompare: boolean) {
  return cards.length
    ? cards.map((card) => <SavedPlanCard key={card.id} card={card} canCompare={canCompare} />)
    : hint('저장한 조건이 없어요.');
}

function libraryPanel(x, { current, summary, cards, links, recent, saved }) {
  return (
    <PanelFrame.ToolBody>
      {x.size ? (
        <>
          {current.rangeOnly ? (
            <details className="plan-detail sg:my-2 sg:min-w-0">
              <DisclosureSummary variant="muted">방식별 예상 비용 보기</DisclosureSummary>
              {optionPrices(current)}
            </details>
          ) : (
            <div className="library-amount sg:grid sg:gap-1 sg:text-muted sg:[&>strong]:text-[28px] sg:[&>strong]:font-[var(--weight-price)] sg:[&>strong]:text-ink sg:[&>small]:text-[14px]">
              <span>현재 예상 비용</span>
              <strong>{band(current)}</strong>
              {current.pendingCosts.length ? (
                <small>{textValue(carryCostSummary(x, current).exclusion || '미확정 비용 별도')}</small>
              ) : (
                ''
              )}
            </div>
          )}
          <PlanSummary summary={summary} />
          {librarySaveAction(current, saved)}
        </>
      ) : (
        ''
      )}
      {x.size ? shareActions() : ''}
      <h3>저장한 견적</h3>
      {hint('이 기기에만 보관 · 연락처·사진·동의 제외')}
      <LiveRegion>
        <div className="saved-plans sg:grid sg:gap-2">{librarySavedRows(cards, Boolean(summary))}</div>
      </LiveRegion>
      {links.length ? <h3>만든 링크</h3> : ''}
      {links.map((v, _index2) => (
        <div
          key={_index2}
          className="saved-item active-link sg:my-2 sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:items-center sg:gap-x-3 sg:[&>button]:col-start-2 sg:[&>button]:row-start-1 sg:[&>button]:row-span-2 sg:[&>button]:min-w-[5.5em] sg:[&>.revoked-status]:col-start-2 sg:[&>.revoked-status]:row-start-1 sg:[&>.revoked-status]:row-span-2 sg:[&>.revoked-status]:grid sg:[&>.revoked-status]:min-h-[52px] sg:[&>.revoked-status]:min-w-[5.5em] sg:[&>.revoked-status]:place-items-center sg:[&>.revoked-status]:text-muted sg:rounded-control sg:border sg:border-solid sg:border-divider sg:p-3.5"
        >
          <strong>{v.kind === 'family' ? '가족용 요약' : '이어쓰기'}</strong>
          {hint(libraryTime(v.expires * 1000) + '까지')}
          {toolBtn('revokeLink', '링크 폐기', v.token, 'action-secondary', 'secondary')}
        </div>
      ))}
      {recent && !x.size ? toolBtn('clearRecent', '최근 초안 지우기', '', 'text-action', 'text') : ''}
    </PanelFrame.ToolBody>
  );
}

function comparisonTable(x, v, now) {
  return (
    <>
      <PanelFrame.ToolBody>
        <PlanComparison comparison={comparedPlans({ data: x, price: now }, v)} />
      </PanelFrame.ToolBody>
      <PanelFrame.Footer>{toolBtn('restore', '저장본으로 이어서 작성', v.id, 'go', 'primary')}</PanelFrame.Footer>
    </>
  );
}

function shareInfo(kind) {
  const family = kind === 'family';
  return (
    <>
      <PanelFrame.ToolBody>
        <h3>
          {localSharing
            ? family
              ? '읽기 전용 링크를 만들까요?'
              : '이어쓰기 링크를 만들까요?'
            : family
              ? '가족에게 요약을 공유할까요?'
              : '다른 기기에서 이어서 쓸까요?'}
        </h3>
        <PlanFacts
          rows={
            family
              ? [
                  ['기간', '24시간 동안 읽기만 가능'],
                  ['포함', '평수, 서비스, 날짜, 예상 비용과 계산 항목. 평수를 모르면 등록한 품목과 수량도 포함'],
                  ['제외', '주소, 메모, 연락처, 사진'],
                ]
              : [
                  ['기간', '30분 안에 한 번만 열 수 있어요'],
                  ['포함', '상세 주소, 짐, 메모를 포함한 초안'],
                  ['제외', '연락처, 동의 내역, 사진'],
                ]
          }
        />
        {localSharing ? hint('지금은 이 기기에서만 열리는 링크예요.') : ''}
        {hint('링크를 삭제해도 상대방이 복사한 내용은 남아요.')}
      </PanelFrame.ToolBody>
      <PanelFrame.Footer>
        {toolBtn('publishLink', '이 범위로 링크 만들기', kind, 'go', 'primary')}
      </PanelFrame.Footer>
    </>
  );
}

function linkResult(v) {
  const url = location.origin + '/#open=' + v.token;
  return (
    <>
      <PanelFrame.ToolBody>
        <h3 className="share-code sg:my-3 sg:rounded-control sg:bg-paper sg:p-3 sg:font-label sg:[&_strong]:tabular-nums">
          {'접근 번호 '}
          <strong>{v.pin}</strong>
        </h3>
        {hint(
          localSharing
            ? '이 기기 전용 · 접근 번호는 한 번만 표시돼요.'
            : '링크와 따로 전달하세요. 이 번호는 지금만 보여요.',
        )}
        <p className="copy-feedback sg:my-1 sg:min-h-0 sg:empty:hidden" id="copyHelp" role="status" />
        <label>
          공유 주소
          <TextInput readOnly={true} id="shareUrl" aria-describedby="copyHelp" defaultValue={textValue(url)} />
        </label>
      </PanelFrame.ToolBody>
      <PanelFrame.Footer>{toolBtn('copy', '주소 복사', '', 'go', 'primary')}</PanelFrame.Footer>
    </>
  );
}

function restoreNotice(id) {
  return (
    <>
      <PanelFrame.ToolBody>
        <h2>현재 입력한 연락처와 사진은 지워져요</h2>
        {hint('이사 조건만 이 기기에 남고 동의 항목은 초기화돼요.')}
      </PanelFrame.ToolBody>
      <PanelFrame.Footer>
        {toolBtn('close', '현재 작성 계속하기', '', 'go', 'primary')}
        {toolBtn('acceptRestore', '연락처·사진을 지우고 불러오기', id, 'text-action', 'text')}
      </PanelFrame.Footer>
    </>
  );
}

export { librarySaveAction, libraryPanel, comparisonTable, shareInfo, linkResult, restoreNotice };
